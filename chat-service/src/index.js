const crypto = require('crypto');
if (!globalThis.crypto) globalThis.crypto = crypto;

const express = require('express');
const cors = require('cors');
const { SecretClient } = require('@azure/keyvault-secrets');
const { DefaultAzureCredential } = require('@azure/identity');
const messageRoutes = require('./routes/messages');
const roomRoutes = require('./routes/rooms');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
app.use(cors());
app.use(express.json());

async function loadSecrets() {
  const credential = new DefaultAzureCredential();
  const client = new SecretClient(
    'https://chatsphere-kv1.vault.azure.net',
    credential
  );
  process.env.COSMOS_CONNECTION = (await client.getSecret('cosmos-connection')).value;
  process.env.SERVICEBUS_CONNECTION = (await client.getSecret('servicebus-connection')).value;
  console.log('✅ Secrets loaded from Key Vault');
}

app.use('/messages', messageRoutes);
app.use('/rooms', roomRoutes);
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'chat' }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('joinRoom', (roomId) => {
    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room ${roomId}`);
  });

  socket.on('typing', ({ roomId, userId }) => {
    socket.to(roomId).emit('typing', { userId });
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
  });
});

// Make io accessible in routes
app.set('io', io);

loadSecrets().then(() => {
  server.listen(3002, () => console.log('🚀 Chat service running on port 3002 with Socket.IO'));
});