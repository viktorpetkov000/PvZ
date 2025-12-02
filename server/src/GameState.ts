import { GameState as IGameState, Cell, Plant, Zombie, Projectile, Explosion, GRID_ROWS, GRID_COLS } from '../../shared/index';

export class GameState implements IGameState {
  players: {
    plants: string | null;
    zombies: string | null;
  };
  grid: Cell[][];
  resources: {
    plants: number;
    zombies: number;
  };
  projectiles: Projectile[] = [];
  explosions: Explosion[] = [];
  zombies: Zombie[] = [];
  lives: number;
  zombieUpgrades: IGameState['zombieUpgrades'];
  lawnMowers: boolean[];
  timeOfDay: number;

  constructor() {
    this.players = {
      plants: null,
      zombies: null
    };
    this.resources = {
      plants: 50, // Initial sun
      zombies: 150  // Initial brains (Increased)
    };
    this.lives = 5;
    this.zombieUpgrades = {
      unlockedTypes: ['basic'],
      damageLevel: 1,
      healthLevel: 1,
      speedLevel: 1,
      brainIncomeLevel: 1
    };
    this.lawnMowers = new Array(GRID_ROWS).fill(true);
    this.timeOfDay = 0;
    this.explosions = [];
    this.grid = this.initializeGrid();
  }

  private initializeGrid(): Cell[][] {
    const grid: Cell[][] = [];
    for (let y = 0; y < GRID_ROWS; y++) {
      const row: Cell[] = [];
      for (let x = 0; x < GRID_COLS; x++) {
        row.push({
          x,
          y,
          plant: null,
          projectiles: [],
          zombies: []
        });
      }
      grid.push(row);
    }
    return grid;
  }

  public addPlayer(socketId: string, role: 'plants' | 'zombies'): boolean {
    if (role === 'plants' && !this.players.plants) {
      this.players.plants = socketId;
      return true;
    }
    if (role === 'zombies' && !this.players.zombies) {
      this.players.zombies = socketId;
      return true;
    }
    return false;
  }

  public removePlayer(socketId: string) {
    if (this.players.plants === socketId) this.players.plants = null;
    if (this.players.zombies === socketId) this.players.zombies = null;
  }

  public placePlant(x: number, y: number, type: Plant['type']): boolean {
    if (x < 0 || x >= GRID_COLS || y < 0 || y >= GRID_ROWS) return false;
    const cell = this.grid[y][x];
    if (cell.plant) return false;

    // Check resources (simple cost for now)
    const cost = type === 'sunflower' ? 50 : type === 'peashooter' ? 100 : 50;
    if (this.resources.plants < cost) return false;

    this.resources.plants -= cost;
    cell.plant = {
      id: Math.random().toString(36).substr(2, 9),
      x,
      y,
      type,
      hp: type === 'wallnut' ? 400 : 100 // Wallnut has more HP
    };
    return true;
  }

  public spawnZombie(y: number, type: Zombie['type']): boolean {
    if (y < 0 || y >= GRID_ROWS) return false;

    // Check resources
    let cost = 50;
    let hp = 100;

    switch (type) {
      case 'basic': cost = 50; hp = 100; break;
      case 'conehead': cost = 100; hp = 250; break;
      case 'buckethead': cost = 125; hp = 500; break;
      case 'football': cost = 175; hp = 800; break;
      case 'gargantuar': cost = 300; hp = 1500; break;
    }

    if (this.resources.zombies < cost) return false;

    this.resources.zombies -= cost;
    const zombie: Zombie = {
      id: Math.random().toString(36).substr(2, 9),
      x: GRID_COLS - 1, // Spawn at right edge
      y,
      type,
      hp
    };
    this.zombies.push(zombie);
    return true;
  }

  public buyUpgrade(type: 'damage' | 'health' | 'speed' | 'unlock_football' | 'unlock_gargantuar'): boolean {
    const upgrades = this.zombieUpgrades;
    let cost = 0;

    switch (type) {
      case 'damage':
        cost = 200 * upgrades.damageLevel;
        if (this.resources.zombies >= cost) {
          this.resources.zombies -= cost;
          upgrades.damageLevel++;
          return true;
        }
        break;
      case 'health':
        cost = 200 * upgrades.healthLevel;
        if (this.resources.zombies >= cost) {
          this.resources.zombies -= cost;
          upgrades.healthLevel++;
          return true;
        }
        break;
      case 'speed':
        cost = 200 * upgrades.speedLevel;
        if (this.resources.zombies >= cost) {
          this.resources.zombies -= cost;
          upgrades.speedLevel++;
          return true;
        }
        break;
      case 'unlock_football':
        cost = 500;
        if (this.resources.zombies >= cost && !upgrades.unlockedTypes.includes('football')) {
          this.resources.zombies -= cost;
          upgrades.unlockedTypes.push('football');
          return true;
        }
        break;
      case 'unlock_gargantuar':
        cost = 1000;
        if (this.resources.zombies >= cost && !upgrades.unlockedTypes.includes('gargantuar')) {
          this.resources.zombies -= cost;
          upgrades.unlockedTypes.push('gargantuar');
          return true;
        }
        break;
    }
    return false;
  }
}
