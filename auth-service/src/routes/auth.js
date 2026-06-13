const express = require('express');
const router = express.Router();
const sql = require('mssql');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// HEALTH CHECK — accessible at /auth/health via ingress
router.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'auth' });
});

// REGISTER — creates a new user account
router.post('/register', async (req, res) => {
  try {
    const { username, email, phone, dob, password } = req.body;

    if (!username || !email || !phone || !dob || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const pool = await sql.connect(process.env.SQL_CONNECTION);

    await pool.request()
      .input('username', sql.NVarChar, username)
      .input('email', sql.NVarChar, email)
      .input('phone', sql.NVarChar, phone)
      .input('dob', sql.Date, dob)
      .input('password', sql.NVarChar, hashedPassword)
      .query(`INSERT INTO Users (username, email, phone, dob, password, status)
              VALUES (@username, @email, @phone, @dob, @password, 'offline')`);

    res.json({ message: 'User registered successfully' });
  } catch (err) {
    if (err.number === 2627) {
      return res.status(409).json({ error: 'Username or email already exists' });
    }
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// LOGIN — validates credentials and returns a JWT token
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const pool = await sql.connect(process.env.SQL_CONNECTION);

    const result = await pool.request()
      .input('email', sql.NVarChar, email)
      .query('SELECT * FROM Users WHERE email = @email');

    const user = result.recordset[0];

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Mark user online
    await pool.request()
      .input('id', sql.Int, user.id)
      .query("UPDATE Users SET status = 'online' WHERE id = @id");

    const token = jwt.sign(
      { userId: user.id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        dob: user.dob,
        profilePic: user.profilePic
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// SEARCH USERS — GET /auth/search?q=keyword
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim() === '') return res.json([]);

    const pool = await sql.connect(process.env.SQL_CONNECTION);

    const result = await pool.request()
      .input('query', sql.NVarChar, `%${q}%`)
      .query('SELECT id, username, email FROM Users WHERE username LIKE @query OR email LIKE @query');

    res.json(result.recordset);
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: 'Search failed' });
  }
});

// LOGOUT — set user offline
router.post('/logout', async (req, res) => {
  try {
    const { userId } = req.body;
    const pool = await sql.connect(process.env.SQL_CONNECTION);
    await pool.request()
      .input('id', sql.Int, userId)
      .query("UPDATE Users SET status = 'offline', lastSeen = GETDATE() WHERE id = @id");
    res.json({ message: 'Logged out' });
  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json({ error: 'Logout failed' });
  }
});

// GET STATUS — for showing online/offline of a specific user
router.get('/status/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const pool = await sql.connect(process.env.SQL_CONNECTION);
    const result = await pool.request()
      .input('id', sql.Int, userId)
      .query('SELECT status, lastSeen FROM Users WHERE id = @id');
    res.json(result.recordset[0] || {});
  } catch (err) {
    console.error('Status error:', err);
    res.status(500).json({ error: 'Status fetch failed' });
  }
});

// UPDATE PROFILE — save profilePic URL and other info
router.put('/profile', async (req, res) => {
  try {
    const { userId, profilePic, username, phone } = req.body;
    const pool = await sql.connect(process.env.SQL_CONNECTION);

    await pool.request()
      .input('id', sql.Int, userId)
      .input('profilePic', sql.NVarChar, profilePic)
      .input('username', sql.NVarChar, username)
      .input('phone', sql.NVarChar, phone)
      .query(`UPDATE Users SET profilePic = @profilePic, username = @username, phone = @phone WHERE id = @id`);

    res.json({ message: 'Profile updated' });
  } catch (err) {
    if (err.number === 2627) {
      return res.status(409).json({ error: 'Username already taken' });
    }
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Update failed' });
  }
});

// GET PROFILE — fetch latest user info
router.get('/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const pool = await sql.connect(process.env.SQL_CONNECTION);
    const result = await pool.request()
      .input('id', sql.Int, userId)
      .query('SELECT id, username, email, phone, dob, profilePic, status, lastSeen FROM Users WHERE id = @id');
    res.json(result.recordset[0] || {});
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ error: 'Fetch failed' });
  }
});

module.exports = router;