const express = require('express');
const cors = require('cors');
const { SecretClient } = require('@azure/keyvault-secrets');
const { DefaultAzureCredential } = require('@azure/identity');
const messageRoutes = require('./routes/messages');
const roomRoutes = require('./routes/rooms');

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

loadSecrets().then(() => {
  app.listen(3002, () => console.log('🚀 Chat service running on port 3002'));
});