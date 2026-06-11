const { ServiceBusClient } = require('@azure/service-bus');
const { SecretClient } = require('@azure/keyvault-secrets');
const { DefaultAzureCredential } = require('@azure/identity');

async function loadSecrets() {
  const credential = new DefaultAzureCredential();
  const client = new SecretClient(
    'https://chatsphere-kv1.vault.azure.net',
    credential
  );
  process.env.SERVICEBUS_CONNECTION = (await client.getSecret('servicebus-connection')).value;
  console.log('✅ Secrets loaded from Key Vault');
}

async function startListening() {
  const sbClient = new ServiceBusClient(process.env.SERVICEBUS_CONNECTION);
  const receiver = sbClient.createReceiver('message-queue');

  receiver.subscribe({
    // Called for every new message in the queue
    processMessage: async (msg) => {
      console.log('📨 New message received:', msg.body);
      // TODO: Send push notification to users in msg.body.roomId
      // TODO: Send email if user has email notifications enabled
    },

    // Called if Service Bus connection has an error
    processError: async (err) => {
      console.error('❌ Service Bus error:', err);
    }
  });

  console.log('🚀 Notification service listening on message-queue...');
}

// Load secrets first, then start listening
loadSecrets().then(startListening);