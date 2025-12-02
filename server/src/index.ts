import express from 'express';
import { createServer } from 'http';
import { Server, Socket } from 'socket.io';
import cors from 'cors';
import { GameState } from './GameState';
import { GameLoop } from './GameLoop';
import { Plant, Zombie } from '../../shared/index';

const app = express();
app.use(cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = 3001;

const gameState = new GameState();
const gameLoop = new GameLoop(gameState, io);

gameLoop.start();

io.on('connection', (socket: Socket) => {
  console.log('User connected:', socket.id);

  // Simple role assignment for now
  if (gameState.addPlayer(socket.id, 'plants')) {
    socket.emit('role', 'plants');
    console.log('Assigned plants to', socket.id);
  } else if (gameState.addPlayer(socket.id, 'zombies')) {
    socket.emit('role', 'zombies');
    console.log('Assigned zombies to', socket.id);
  } else {
    socket.emit('role', 'spectator');
    console.log('Assigned spectator to', socket.id);
  }

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    gameState.removePlayer(socket.id);
  });

  socket.on('placePlant', (data: { x: number, y: number, type: Plant['type'] }) => {
    if (socket.id !== gameState.players.plants) return;
    if (gameState.placePlant(data.x, data.y, data.type)) {
      io.emit('gameState', gameState); // Broadcast immediately for responsiveness
    }
  });

  socket.on('spawnZombie', (data: { y: number, type: Zombie['type'] }) => {
    if (socket.id !== gameState.players.zombies) return;
    if (gameState.spawnZombie(data.y, data.type)) {
      io.emit('gameState', gameState);
    }
  });

  socket.on('buyUpgrade', (data: { type: 'damage' | 'health' | 'speed' | 'unlock_football' | 'unlock_gargantuar' }) => {
    if (socket.id !== gameState.players.zombies) return;
    if (gameState.buyUpgrade(data.type)) {
      io.emit('gameState', gameState);
    }
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
