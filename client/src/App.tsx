import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import './App.css';
import { GameBoard } from './components/GameBoard';
import type { GameState, Plant, Zombie } from '../../shared/index';

function App() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [role, setRole] = useState<'plants' | 'zombies' | 'spectator' | null>(null);
  const [selectedPlant, setSelectedPlant] = useState<Plant['type']>('peashooter');
  const [selectedZombie, setSelectedZombie] = useState<Zombie['type']>('basic');
  const [isShopOpen, setIsShopOpen] = useState(false);

  useEffect(() => {
    const newSocket = io('http://localhost:3001');
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Connected to server');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from server');
      setIsConnected(false);
    });

    newSocket.on('gameState', (state: GameState) => {
      setGameState(state);
    });

    newSocket.on('role', (r: 'plants' | 'zombies' | 'spectator') => {
      setRole(r);
      console.log('Assigned role:', r);
    });

    return () => {
      newSocket.close();
    };
  }, []);

  const handlePlacePlant = (x: number, y: number) => {
    if (socket && role === 'plants') {
      socket.emit('placePlant', { x, y, type: selectedPlant });
    }
  };

  const handleSpawnZombie = (y: number) => {
    if (socket && role === 'zombies') {
      socket.emit('spawnZombie', { y, type: selectedZombie });
    }
  };

  const handleBuyUpgrade = (type: 'damage' | 'health' | 'speed' | 'unlock_football' | 'unlock_gargantuar') => {
    if (socket && role === 'zombies') {
      socket.emit('buyUpgrade', { type });
    }
  };

  return (
    <div className="App">
      <div className="header-hud">
        <h1>Multiplayer PvZ</h1>
        <div className="hud-stats">
          <span>Status: {isConnected ? '🟢' : '🔴'}</span>
          <span> | Role: {role?.toUpperCase() || 'NONE'}</span>
          {gameState && (
            <>
              <span> | ☀️ {gameState.resources.plants}</span>
              <span> | 🧠 {gameState.resources.zombies}</span>
              <span> | ❤️ {gameState.lives}</span>
            </>
          )}
        </div>
      </div>

      <div className="game-container">
        <GameBoard
          gameState={gameState}
          role={role}
          onPlacePlant={handlePlacePlant}
          onSpawnZombie={(y) => handleSpawnZombie(y)}
        />
      </div>

      <div className="controls-bar">
        {role === 'plants' && (
          <div className="controls">
            <div className={`control-btn ${selectedPlant === 'peashooter' ? 'active' : ''}`} onClick={() => setSelectedPlant('peashooter')}>
              <div className="plant peashooter" style={{ width: 30, height: 30 }}></div>
              <span>Peashooter (100)</span>
            </div>
            <div className={`control-btn ${selectedPlant === 'sunflower' ? 'active' : ''}`} onClick={() => setSelectedPlant('sunflower')}>
              <div className="plant sunflower" style={{ width: 30, height: 30 }}></div>
              <span>Sunflower (50)</span>
            </div>
            <div className={`control-btn ${selectedPlant === 'wallnut' ? 'active' : ''}`} onClick={() => setSelectedPlant('wallnut')}>
              <div className="plant wallnut" style={{ width: 30, height: 30 }}></div>
              <span>Wallnut (50)</span>
            </div>
            <div className={`control-btn ${selectedPlant === 'cherrybomb' ? 'active' : ''}`} onClick={() => setSelectedPlant('cherrybomb')}>
              <div className="plant cherrybomb" style={{ width: 30, height: 30 }}></div>
              <span>Cherry Bomb (150)</span>
            </div>
            <div className={`control-btn ${selectedPlant === 'chomper' ? 'active' : ''}`} onClick={() => setSelectedPlant('chomper')}>
              <div className="plant chomper" style={{ width: 30, height: 30 }}></div>
              <span>Chomper (150)</span>
            </div>
          </div>
        )}

        {role === 'zombies' && gameState && (
          <div className="zombie-controls">
            <div className="controls">
              <span>Spawn:</span>
              <button className={selectedZombie === 'basic' ? 'selected' : ''} onClick={() => setSelectedZombie('basic')}>Basic (50)</button>
              <button className={selectedZombie === 'conehead' ? 'selected' : ''} onClick={() => setSelectedZombie('conehead')}>Conehead (100)</button>
              <button className={selectedZombie === 'buckethead' ? 'selected' : ''} onClick={() => setSelectedZombie('buckethead')}>Buckethead (125)</button>
              {gameState.zombieUpgrades?.unlockedTypes?.includes('football') && (
                <button className={selectedZombie === 'football' ? 'selected' : ''} onClick={() => setSelectedZombie('football')}>Football (175)</button>
              )}
              {gameState.zombieUpgrades?.unlockedTypes?.includes('gargantuar') && (
                <button className={selectedZombie === 'gargantuar' ? 'selected' : ''} onClick={() => setSelectedZombie('gargantuar')}>Gargantuar (300)</button>
              )}
            </div>

            <button className="shop-toggle-btn" onClick={() => setIsShopOpen(!isShopOpen)}>
              {isShopOpen ? 'Close Shop' : 'Open Shop'}
            </button>

            {isShopOpen && (
              <div className="shop-modal">
                <h3>Zombie Upgrades</h3>
                <button className="upgrade-btn" onClick={() => handleBuyUpgrade('damage')}>
                  Damage (Lvl {gameState.zombieUpgrades?.damageLevel || 1})
                  <small>Cost: {200 * (gameState.zombieUpgrades?.damageLevel || 1)}</small>
                </button>
                <button className="upgrade-btn" onClick={() => handleBuyUpgrade('health')}>
                  Health (Lvl {gameState.zombieUpgrades?.healthLevel || 1})
                  <small>Cost: {200 * (gameState.zombieUpgrades?.healthLevel || 1)}</small>
                </button>
                <button className="upgrade-btn" onClick={() => handleBuyUpgrade('speed')}>
                  Speed (Lvl {gameState.zombieUpgrades?.speedLevel || 1})
                  <small>Cost: {200 * (gameState.zombieUpgrades?.speedLevel || 1)}</small>
                </button>
                <button className="upgrade-btn" onClick={() => handleBuyUpgrade('brain_income' as any)}>
                  Brain Income (Lvl {gameState.zombieUpgrades?.brainIncomeLevel || 1})
                  <small>Cost: {500 * (gameState.zombieUpgrades?.brainIncomeLevel || 1)}</small>
                </button>

                {!gameState.zombieUpgrades?.unlockedTypes?.includes('football') && (
                  <button className="upgrade-btn" onClick={() => handleBuyUpgrade('unlock_football')}>
                    Unlock Football Zombie
                    <small>Cost: 500</small>
                  </button>
                )}
                {!gameState.zombieUpgrades?.unlockedTypes?.includes('gargantuar') && (
                  <button className="upgrade-btn" onClick={() => handleBuyUpgrade('unlock_gargantuar')}>
                    Unlock Gargantuar
                    <small>Cost: 1000</small>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
