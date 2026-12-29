if (require('fs').existsSync('.env')) process.loadEnvFile();
const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());
app.use(express.static(require('path').join(__dirname, 'public')));
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.post('/signup', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email and password are required' });
  const hash = await bcrypt.hash(password, 10);
  const result = await pool.query(
    'INSERT INTO users (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING RETURNING id, email',
    [email, hash]
  );
  if (result.rowCount === 0) return res.status(409).json({ error: 'Email already registered' });
  res.status(201).json(result.rows[0]);
});

app.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email and password are required' });
  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.json({ token });
});

// Everything below this needs a valid token
app.use((req, res, next) => {
  const token = (req.headers.authorization || '').split(' ')[1];
  try {
    req.userId = jwt.verify(token, process.env.JWT_SECRET).userId;
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
});

app.post('/applications', async (req, res) => {
  const { company, role } = req.body || {};
  if (!company || !role) return res.status(400).json({ error: 'company and role are required' });
  const result = await pool.query(
    'INSERT INTO applications (company, role, user_id) VALUES ($1, $2, $3) RETURNING *',
    [company, role, req.userId]
  );
  res.status(201).json(result.rows[0]);
});

app.get('/applications', async (req, res) => {
  const result = await pool.query('SELECT * FROM applications WHERE user_id = $1 ORDER BY id', [req.userId]);
  res.json(result.rows);
});

app.put('/applications/:id', async (req, res) => {
  const { company, role, status } = req.body || {};
  const result = await pool.query(
    `UPDATE applications
     SET company = COALESCE($1, company), role = COALESCE($2, role), status = COALESCE($3, status)
     WHERE id = $4 AND user_id = $5 RETURNING *`,
    [company, role, status, Number(req.params.id), req.userId]
  );
  if (result.rowCount === 0) return res.status(404).json({ error: 'Not found' });
  res.json(result.rows[0]);
});

app.delete('/applications/:id', async (req, res) => {
  const result = await pool.query(
    'DELETE FROM applications WHERE id = $1 AND user_id = $2',
    [Number(req.params.id), req.userId]
  );
  if (result.rowCount === 0) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

app.listen(process.env.PORT || 3000, () => console.log('Server running'));