const express = require('express');
const router = express.Router();
const { CosmosClient } = require('@azure/cosmos');

function getContainer() {
  const client = new CosmosClient(process.env.COSMOS_CONNECTION);
  return client.database('chatsphere-db').container('rooms');
}

// POST / — Create a new room
router.post('/', async (req, res) => {
  try {
    const { name, description, createdBy } = req.body;
    const room = {
      id: `room-${Date.now()}`,
      roomId: `room-${Date.now()}`,
      name,
      description,
      createdBy,
      members: [createdBy],
      createdAt: new Date().toISOString()
    };
    const { resource } = await getContainer().items.create(room);
    res.json(resource);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET / — List all rooms
router.get('/', async (req, res) => {
  try {
    const { resources } = await getContainer().items
      .query('SELECT * FROM c')
      .fetchAll();
    res.json(resources);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /:roomId/join — Join a room
router.post('/:roomId/join', async (req, res) => {
  try {
    const { roomId } = req.params;
    const { userId } = req.body;
    const container = getContainer();
    const { resources } = await container.items
      .query({
        query: 'SELECT * FROM c WHERE c.roomId = @roomId',
        parameters: [{ name: '@roomId', value: roomId }]
      }).fetchAll();

    const room = resources[0];
    if (!room) return res.status(404).json({ error: 'Room not found' });
    if (!room.members.includes(userId)) room.members.push(userId);
    const { resource } = await container.items.upsert(room);
    res.json(resource);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;