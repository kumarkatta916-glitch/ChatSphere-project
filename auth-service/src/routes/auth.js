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
    const { username, email, password } = req.body;

    // bcrypt.hash(password, 12) — 12 = cost factor, higher = slower = more secure
    const hashedPassword = await bcrypt.hash(password, 12);

    const pool = await sql.connect(process.env.SQL_CONNECTION);

    // Parameterized query (@username etc.) PREVENTS SQL injection attacks
    await pool.request()
      .input('username', sql.NVarChar, username)
      .input('email', sql.NVarChar, email)
      .input('password', sql.NVarChar, hashedPassword)
      .query('INSERT INTO Users (username, email, password) VALUES (@username, @email, @password)');

    res.json({ message: 'User registered successfully' });
  } catch (err) {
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

    // bcrypt.compare() checks password against the stored hash — secure comparison
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // jwt.sign() creates a token with payload {userId, username}, expires in 24 hours
    const token = jwt.sign(
      { userId: user.id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({ token, user: { id: user.id, username: user.username } });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;