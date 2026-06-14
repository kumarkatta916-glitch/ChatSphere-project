const express = require('express');
const router = express.Router();
const { CosmosClient } = require('@azure/cosmos');
const { ServiceBusClient } = require('@azure/service-bus');

// POST / — Send a new message
router.post('/', async (req, res) => {
  try {
    const { roomId, userId, username, text, fileUrl } = req.body;
    const cosmosClient = new CosmosClient(process.env.COSMOS_CONNECTION);
    const container = cosmosClient
      .database('chatsphere-db')
      .container('messages');

    const message = {
      id: `msg-${Date.now()}`,
      roomId,
      userId,
      username,
      text,
      fileUrl: fileUrl || null,
      timestamp: new Date().toISOString(),
      reactions: [],
      readBy: [userId]
    };

    const { resource } = await container.items.create(message);

    // Emit real-time event to room
    const io = req.app.get('io');
    if (io) io.to(roomId).emit('newMessage', resource);

    // Publish to Service Bus
    const sbClient = new ServiceBusClient(process.env.SERVICEBUS_CONNECTION);
    const sender = sbClient.createSender('message-queue');
    await sender.sendMessages({ body: message });
    await sender.close();
    await sbClient.close();

    res.json(resource);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /:roomId — Get latest 50 messages for a room
router.get('/:roomId', async (req, res) => {
  try {
    const { roomId } = req.params;
    const cosmosClient = new CosmosClient(process.env.COSMOS_CONNECTION);
    const container = cosmosClient
      .database('chatsphere-db')
      .container('messages');

    const { resources } = await container.items.query({
      query: 'SELECT * FROM c WHERE c.roomId = @roomId ORDER BY c.timestamp DESC OFFSET 0 LIMIT 50',
      parameters: [{ name: '@roomId', value: roomId }]
    }).fetchAll();

    res.json(resources);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// In-memory typing status: { roomId: { userId: timestamp } }
const typingUsers = {};

// POST /typing — mark a user as typing in a room
router.post('/typing', (req, res) => {
  const { roomId, userId } = req.body;
  if (!typingUsers[roomId]) typingUsers[roomId] = {};
  typingUsers[roomId][userId] = Date.now();
  res.json({ ok: true });
});

// GET /typing/:roomId — get who's typing (excluding stale entries > 3s old)
router.get('/typing/:roomId', (req, res) => {
  const { roomId } = req.params;
  const now = Date.now();
  const active = [];
  if (typingUsers[roomId]) {
    for (const [userId, ts] of Object.entries(typingUsers[roomId])) {
      if (now - ts < 3000) active.push(userId);
    }
  }
  res.json({ typing: active });
});

// POST /read — mark messages as read by a user
router.post('/read', async (req, res) => {
  try {
    const { roomId, userId } = req.body;
    const cosmosClient = new CosmosClient(process.env.COSMOS_CONNECTION);
    const container = cosmosClient
      .database('chatsphere-db')
      .container('messages');

    const { resources } = await container.items.query({
      query: 'SELECT * FROM c WHERE c.roomId = @roomId',
      parameters: [{ name: '@roomId', value: roomId }]
    }).fetchAll();

    for (const msg of resources) {
      if (!msg.readBy.includes(userId)) {
        msg.readBy.push(userId);
        await container.item(msg.id, msg.roomId).replace(msg);
      }
    }

    const io = req.app.get('io');
    if (io) io.to(roomId).emit('messagesRead', { userId });

    res.json({ ok: true });
  } catch (err) {
    console.error('Read receipt error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /conversations/:userId — list all rooms this user has messages in
router.get('/conversations/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const cosmosClient = new CosmosClient(process.env.COSMOS_CONNECTION);
    const container = cosmosClient.database('chatsphere-db').container('messages');

    const { resources } = await container.items.query({
      query: 'SELECT DISTINCT c.roomId, c.userId, c.username FROM c WHERE CONTAINS(c.roomId, @userId)',
      parameters: [{ name: '@userId', value: userId }]
    }).fetchAll();

    // Build unique room list with the OTHER user's info
    const rooms = {};
    for (const r of resources) {
      if (r.userId !== userId) {
        rooms[r.roomId] = { roomId: r.roomId, userId: r.userId, username: r.username };
      }
    }
    res.json(Object.values(rooms));
  } catch (err) {
    console.error('Conversations error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;