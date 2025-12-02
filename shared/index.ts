export interface GameState {
    players: {
        plants: string | null;
        zombies: string | null;
    };
    grid: Cell[][];
    resources: {
        plants: number;
        zombies: number;
    };
    zombies: Zombie[];
    projectiles: Projectile[];
    explosions: Explosion[];
    lives: number;
    zombieUpgrades: ZombieUpgrades;
    lawnMowers: boolean[]; // true if mower is available in that row
    timeOfDay: number; // 0-100, 0=Day, 50=Night
}

export interface ZombieUpgrades {
    unlockedTypes: Zombie['type'][];
    damageLevel: number;
    healthLevel: number;
    speedLevel: number;
    brainIncomeLevel: number;
}

export interface Cell {
    x: number;
    y: number;
    plant: Plant | null;
    projectiles: Projectile[];
    zombies: Zombie[];
}

export interface Entity {
    id: string;
    x: number;
    y: number;
    hp: number;
}

export interface Plant extends Entity {
    type: 'peashooter' | 'sunflower' | 'wallnut' | 'cherrybomb' | 'chomper';
    lastSunTime?: number;
    lastActionTime?: number; // For chomper/cherrybomb
}

export interface Zombie extends Entity {
    type: 'basic' | 'conehead' | 'buckethead' | 'football' | 'gargantuar';
    lastAttackTime?: number;
}

export interface Projectile extends Entity {
    damage: number;
    speed: number;
}

export interface Explosion {
    id: string;
    x: number;
    y: number;
    radius: number;
    createdAt: number;
}

export const GRID_ROWS = 5;
export const GRID_COLS = 9;
