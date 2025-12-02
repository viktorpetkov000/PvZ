import React from 'react';
import type { GameState, Cell } from '../../../shared/index';
import { GRID_ROWS, GRID_COLS } from '../../../shared/index';

interface GameBoardProps {
  gameState: GameState | null;
  role: 'plants' | 'zombies' | 'spectator' | null;
  onPlacePlant: (x: number, y: number) => void;
  onSpawnZombie: (y: number) => void;
}

export const GameBoard: React.FC<GameBoardProps> = ({ gameState, role, onPlacePlant, onSpawnZombie }) => {
  if (!gameState) return <div>Loading game state...</div>;

  const renderCell = (cell: Cell) => {
    return (
      <div
        key={`${cell.x}-${cell.y}`}
        className="cell"
        onClick={() => {
          if (role === 'plants') onPlacePlant(cell.x, cell.y);
          if (role === 'zombies') onSpawnZombie(cell.y);
        }}
      >
        {cell.plant && (
          <div className={`plant ${cell.plant.type}`}>
            {cell.plant.type[0].toUpperCase()}
            {/* HP Bar */}
            <div style={{
              position: 'absolute',
              bottom: '-5px',
              left: '0',
              width: '100%',
              height: '4px',
              backgroundColor: 'red'
            }}>
              <div style={{
                width: `${(cell.plant.hp / (cell.plant.type === 'wallnut' ? 400 : 100)) * 100}%`,
                height: '100%',
                backgroundColor: 'lime'
              }} />
            </div>
            {/* Cooldown/State Indicator for Chomper */}
            {cell.plant.type === 'chomper' && cell.plant.lastActionTime && Date.now() < cell.plant.lastActionTime && (
              <div style={{ position: 'absolute', top: -10, fontSize: '0.5em' }}>Chewing...</div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      <div style={{ position: 'absolute', top: 10, left: 10, color: 'white', zIndex: 100 }}>
        Lives: {gameState.lives}
      </div>
      <div className="game-board" style={{ gridTemplateColumns: `repeat(${GRID_COLS}, 1fr)`, gridTemplateRows: `repeat(${GRID_ROWS}, 1fr)` }}>
        {gameState.grid.flatMap(row => row.map(cell => renderCell(cell)))}

        {/* Render Zombies absolute for smooth movement */}
        {gameState.zombies.map(zombie => {
          const hpPercent = (zombie.hp / 100) * 100; // Simplified max HP
          let accessory = null;
          if (zombie.type === 'conehead') {
            accessory = <div style={{
              position: 'absolute', top: -15, left: '20%', width: '60%', height: 20,
              backgroundColor: 'orange',
              borderRadius: '50% 50% 0 0',
              opacity: hpPercent < 50 ? 0.5 : 1 // Damaged look
            }} />;
          } else if (zombie.type === 'buckethead') {
            accessory = <div style={{
              position: 'absolute', top: -15, left: '20%', width: '60%', height: 20,
              backgroundColor: 'silver',
              borderRadius: '5px 5px 0 0',
              border: '2px solid grey',
              opacity: hpPercent < 50 ? 0.5 : 1 // Damaged look
            }} />;
          }

          return (
            <div
              key={zombie.id}
              className={`zombie ${zombie.type}`}
              style={{
                position: 'absolute',
                left: `${(zombie.x / GRID_COLS) * 100}%`,
                top: `${(zombie.y / GRID_ROWS) * 100}%`,
                width: `${100 / GRID_COLS}%`,
                height: `${100 / GRID_ROWS}%`,
                backgroundColor: 'red',
                borderRadius: '50%',
                pointerEvents: 'none'
              }}
            >
              {accessory}
              Z
              {/* Zombie HP Bar */}
              <div style={{
                position: 'absolute',
                top: '-10px',
                left: '0',
                width: '100%',
                height: '4px',
                backgroundColor: 'red'
              }}>
                <div style={{
                  width: `${Math.max(0, Math.min(100, hpPercent))}%`,
                  height: '100%',
                  backgroundColor: 'lime'
                }} />
              </div>
            </div>
          )
        })}

        {/* Render Projectiles */}
        {gameState.projectiles.map(proj => (
          <div
            key={proj.id}
            className="projectile"
            style={{
              position: 'absolute',
              left: `${(proj.x / GRID_COLS) * 100}%`,
              top: `${(proj.y / GRID_ROWS) * 100}%`,
              width: `${100 / GRID_COLS / 2}%`,
              height: `${100 / GRID_ROWS / 2}%`,
              backgroundColor: '#00FF00',
              borderRadius: '50%',
              pointerEvents: 'none',
              transform: 'translate(50%, 50%)'
            }}
          />
        ))}

        {/* Render Explosions */}
        {gameState.explosions && gameState.explosions.map(exp => (
          <div
            key={exp.id}
            className="explosion"
            style={{
              position: 'absolute',
              left: `${(exp.x / GRID_COLS) * 100}%`,
              top: `${(exp.y / GRID_ROWS) * 100}%`,
              width: `${(exp.radius * 2 / GRID_COLS) * 100}%`,
              height: `${(exp.radius * 2 / GRID_ROWS) * 100}%`,
              backgroundColor: 'rgba(255, 0, 0, 0.5)',
              borderRadius: '50%',
              pointerEvents: 'none',
              transform: 'translate(-50%, -50%)', // Center on x,y
              zIndex: 200
            }}
          >
            💥
          </div>
        ))}

        {/* Render Lawn Mowers */}
        {gameState.lawnMowers && gameState.lawnMowers.map((active, index) => active && (
          <div
            key={`mower-${index}`}
            className="lawn-mower"
            style={{
              position: 'absolute',
              left: '-12%', // Slightly off-screen to the left
              top: `${(index / GRID_ROWS) * 100}%`,
              width: `${100 / GRID_COLS}%`,
              height: `${100 / GRID_ROWS}%`,
              transition: 'left 0.5s ease-in'
            }}
          >
            🚜
          </div>
        ))}
      </div>
    </div>
  );
};
