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

module.exports = router;