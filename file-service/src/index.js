const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { BlobServiceClient } = require('@azure/storage-blob');
const { SecretClient } = require('@azure/keyvault-secrets');
const { DefaultAzureCredential } = require('@azure/identity');

const app = express();
app.use(cors());
app.use(express.json());

// Store file in RAM as Buffer — streams directly to Blob Storage
const upload = multer({ storage: multer.memoryStorage() });

async function loadSecrets() {
  const credential = new DefaultAzureCredential();
  const client = new SecretClient(
    'https://chatsphere-kv1.vault.azure.net',
    credential
  );
  process.env.BLOB_CONNECTION = (await client.getSecret('blob-connection')).value;
  console.log('✅ Secrets loaded from Key Vault');
}

// POST /upload — Upload a file to Blob Storage
app.post('/upload', upload.single('file'), async (req, res) => {
  try {
    const { roomId, userId } = req.body;
    const file = req.file; // Contains: buffer, originalname, mimetype, size

    const blobServiceClient = BlobServiceClient
      .fromConnectionString(process.env.BLOB_CONNECTION);

    const containerClient = blobServiceClient
      .getContainerClient('chat-files');

    // Hierarchical blob name: roomId/userId/timestamp-filename
    const safeFilename = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const blobName = `${roomId}/${userId}/${Date.now()}-${safeFilename}`;
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);

    await blockBlobClient.uploadData(file.buffer, {
      // Set Content-Type so browsers open PDFs/images correctly
      blobHTTPHeaders: { blobContentType: file.mimetype }
    });

    res.json({
      url: blockBlobClient.url,
      blobName,
      originalName: file.originalname,
      size: file.size
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /upload/profile — Upload profile picture to profile-pics container
app.post('/upload/profile', upload.single('file'), async (req, res) => {
  try {
    const { userId } = req.body;
    const file = req.file;

    const blobServiceClient = BlobServiceClient
      .fromConnectionString(process.env.BLOB_CONNECTION);

    const containerClient = blobServiceClient
      .getContainerClient('profile-pics');

    const safeFilename = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const blobName = `${userId}-${Date.now()}-${safeFilename}`;
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);

    await blockBlobClient.uploadData(file.buffer, {
      blobHTTPHeaders: { blobContentType: file.mimetype }
    });

    res.json({
      url: blockBlobClient.url,
      blobName
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'file' }));

loadSecrets().then(() => {
  app.listen(3004, () => console.log('🚀 File service running on port 3004'));
});