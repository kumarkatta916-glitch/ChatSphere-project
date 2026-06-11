const express = require('express');
const cors = require('cors');
const { SecretClient } = require('@azure/keyvault-secrets');
const { DefaultAzureCredential } = require('@azure/identity');
const authRoutes = require('./routes/auth');

const app = express();
app.use(cors());
app.use(express.json());

async function loadSecrets() {
  const credential = new DefaultAzureCredential();
  const client = new SecretClient(
    'https://chatsphere-kv1.vault.azure.net',
    credential
  );
  process.env.SQL_CONNECTION = (await client.getSecret('sql-connection')).value;
  process.env.JWT_SECRET = (await client.getSecret('jwt-secret')).value;
  console.log('✅ Secrets loaded from Key Vault');
}

app.use('/auth', authRoutes);
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'auth' }));

loadSecrets().then(() => {
  app.listen(3001, () => console.log('🚀 Auth service running on port 3001'));
});