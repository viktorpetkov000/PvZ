import { GameState } from './GameState';
import { Server } from 'socket.io';

export class GameLoop {
  private gameState: GameState;
  private io: Server;
  private interval: NodeJS.Timeout | null = null;
  private readonly TICK_RATE = 1000 / 30; // 30 TPS

  constructor(gameState: GameState, io: Server) {
    this.gameState = gameState;
    this.io = io;
  }

  public start() {
    if (this.interval) return;
    this.interval = setInterval(() => {
      this.update();
      this.broadcast();
    }, this.TICK_RATE);
  }

  public stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  private update() {
    // Resource generation (1 per second)
    if (Math.random() < 1 / 30) {
      this.gameState.resources.plants += 1;
      this.gameState.resources.zombies += 1;
    }

    // Passive Brain Income
    if (Math.random() < 1 / 30) {
      const income = 5 * (this.gameState.zombieUpgrades.brainIncomeLevel || 1);
      this.gameState.resources.zombies += income;
    }

    // Day/Night Cycle
    this.gameState.timeOfDay = (this.gameState.timeOfDay + 0.05) % 100;

    // Move Zombies
    this.gameState.zombies.forEach(zombie => {
      if (zombie.hp <= 0) return; // Skip dead zombies

      // Stats based on type
      let speed = 0.02;
      let damage = 10;

      if (zombie.type === 'football') speed = 0.04;
      if (zombie.type === 'gargantuar') {
        speed = 0.01;
        damage = 999; // Instakill
      }

      // Apply upgrades
      speed *= (this.gameState.zombieUpgrades.speedLevel || 1);
      damage *= (this.gameState.zombieUpgrades.damageLevel || 1);

      // Simple movement: move left if no plant in front (or eating)
      const cellX = Math.floor(zombie.x);
      const cellY = Math.floor(zombie.y);

      const cell = this.gameState.grid[cellY] && this.gameState.grid[cellY][cellX];
      if (cell && cell.plant) {
        // Attack plant
        if (!zombie.lastAttackTime || Date.now() - zombie.lastAttackTime >= 1000) {
          cell.plant.hp -= damage;
          zombie.lastAttackTime = Date.now();
          if (cell.plant.hp <= 0) {
            cell.plant = null;
          }
        }
      } else {
        // Move
        zombie.x -= speed;
      }

      // Lawn Mower Logic
      if (zombie.x < 0) {
        if (this.gameState.lawnMowers[cellY]) {
          // Activate Mower
          this.gameState.lawnMowers[cellY] = false;
          // Kill all zombies in this row
          this.gameState.zombies.forEach(z => {
            if (Math.floor(z.y) === cellY) {
              z.hp = -9999;
            }
          });
        } else {
          // Lose Life
          this.gameState.lives--;
          zombie.hp = -9999; // Remove zombie
          if (this.gameState.lives <= 0) {
            // Game Over logic (reset for now)
            this.gameState.lives = 5;
            this.gameState.zombies = [];
            this.gameState.grid = this.gameState.grid.map(row => row.map(c => ({ ...c, plant: null })));
            this.gameState.lawnMowers = this.gameState.lawnMowers.map(() => true);
          }
        }
      }
    });

    // Plant logic (Shooting, Sunflowers, Special)
    const now = Date.now();
    this.gameState.grid.forEach((row, y) => {
      row.forEach((cell, x) => {
        if (!cell.plant) return;

        // Sunflower
        if (cell.plant.type === 'sunflower') {
          if (!cell.plant.lastSunTime) cell.plant.lastSunTime = now;
          if (now - cell.plant.lastSunTime >= 5000) {
            this.gameState.resources.plants += 25;
            cell.plant.lastSunTime = now;
          }
        }

        // Peashooter
        else if (cell.plant.type === 'peashooter') {
          // Check if zombie in row
          const zombieInRow = this.gameState.zombies.some(z => Math.floor(z.y) === y && z.x > x && z.hp > 0);
          if (zombieInRow) {
            if (!cell.plant.lastActionTime || now - cell.plant.lastActionTime >= 1500) {
              // console.log('Peashooter shooting at', x, y);
              this.gameState.projectiles.push({
                id: Math.random().toString(36).substr(2, 9),
                x: x + 0.5,
                y: y,
                damage: 20,
                speed: 0.2,
                hp: 1
              });
              cell.plant.lastActionTime = now;
            }
          }
        }
        // Chomper
        else if (cell.plant.type === 'chomper') {
          const isChewing = cell.plant.lastActionTime && now < cell.plant.lastActionTime;

          if (!isChewing) {
            // Look for zombie in front (range 1.5 cells)
            const targetZombie = this.gameState.zombies.find(z => Math.floor(z.y) === y && z.x >= x && z.x < x + 1.5 && z.hp > 0);
            if (targetZombie) {
              console.log('Chomper eating zombie at', targetZombie.x, targetZombie.y);
              targetZombie.hp = -999; // Eat
              cell.plant.lastActionTime = now + 10000; // Cooldown ends 10s from now
            }
          }
        }
        // Cherry Bomb
        else if (cell.plant.type === 'cherrybomb') {
          if (!cell.plant.lastActionTime) cell.plant.lastActionTime = now; // Set spawn time
          if (now - cell.plant.lastActionTime >= 2000) {
            // Explode
            this.gameState.explosions.push({
              id: Math.random().toString(36).substr(2, 9),
              x: x + 0.5,
              y: y + 0.5,
              radius: 1.5,
              createdAt: now
            });

            // Damage zombies in 3x3 area
            this.gameState.zombies.forEach(z => {
              if (Math.abs(z.x - (x + 0.5)) <= 1.5 && Math.abs(z.y - (y + 0.5)) <= 1.5) {
                z.hp -= 1800; // Massive damage
              }
            });

            // Remove plant
            cell.plant = null;
          }
        }
      });
    });

    // Move Projectiles
    this.gameState.projectiles.forEach((proj, pIndex) => {
      proj.x += proj.speed;
      // Check collision
      const hitZombie = this.gameState.zombies.find(z => Math.abs(z.x - proj.x) < 0.5 && Math.floor(z.y) === proj.y && z.hp > 0);
      if (hitZombie) {
        hitZombie.hp -= proj.damage;
        this.gameState.projectiles.splice(pIndex, 1);
      } else if (proj.x > 9) {
        this.gameState.projectiles.splice(pIndex, 1);
      }
    });

    // Clean up dead zombies
    for (let i = this.gameState.zombies.length - 1; i >= 0; i--) {
      if (this.gameState.zombies[i].hp <= 0) {
        this.gameState.zombies.splice(i, 1);
        this.gameState.resources.zombies += 50; // Kill reward
      }
    }

    // Clean up explosions
    // Reuse 'now' from top of update()
    for (let i = this.gameState.explosions.length - 1; i >= 0; i--) {
      if (now - this.gameState.explosions[i].createdAt > 500) { // Remove after 0.5s
        this.gameState.explosions.splice(i, 1);
      }
    }
    this.io.emit('gameState', this.gameState);
  }

  private broadcast() {
    this.io.emit('gameState', this.gameState);
  }
}
