const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 80;

// Pool de PostgreSQL
const pool = new Pool({
  host: process.env.PGHOST,
  port: process.env.PGPORT || 5432,
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  max: 10,
  idleTimeoutMillis: 30000,
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Bootstrap DB: crear tabla y sembrar datos si está vacío
async function bootstrap() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      price NUMERIC(12,2) NOT NULL,
      description TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);

  const { rows } = await pool.query('SELECT COUNT(*)::int AS c FROM products;');
  if (rows[0].c === 0) {
    const sample = [
      ['Laptop Pro', 'Electronics', 15, 1299.99, 'High-performance laptop'],
      ['Wireless Mouse', 'Electronics', 45, 29.99, 'Ergonomic wireless mouse'],
      ['Office Chair', 'Furniture', 8, 199.99, 'Comfortable office chair'],
      ['Coffee Beans', 'Food', 120, 12.99, 'Premium coffee beans'],
      ['Notebook Set', 'Office Supplies', 200, 8.99, 'Pack of 3 notebooks'],
    ];
    for (const p of sample) {
      await pool.query(
        'INSERT INTO products (name, category, quantity, price, description) VALUES ($1,$2,$3,$4,$5);',
        p
      );
    }
  }
}
bootstrap().catch(err => {
  console.error('DB bootstrap error:', err);
  process.exit(1);
});

// Rutas API
app.get('/api/products', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM products ORDER BY created_at DESC;');
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/products/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM products WHERE id = $1;', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Product not found' });
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/products', async (req, res) => {
  const { name, category, quantity, price, description } = req.body;
  if (!name || !category || quantity === undefined || price === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO products (name, category, quantity, price, description) VALUES ($1,$2,$3,$4,$5) RETURNING id;',
      [name, category, quantity, price, description]
    );
    res.json({ id: result.rows[0].id, message: 'Product created successfully' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/products/:id', async (req, res) => {
  const { name, category, quantity, price, description } = req.body;
  try {
    const q = await pool.query(
      `UPDATE products
       SET name=$1, category=$2, quantity=$3, price=$4, description=$5, updated_at=NOW()
       WHERE id=$6`,
      [name, category, quantity, price, description, req.params.id]
    );
    if (q.rowCount === 0) return res.status(404).json({ error: 'Product not found' });
    res.json({ message: 'Product updated successfully' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    const q = await pool.query('DELETE FROM products WHERE id = $1;', [req.params.id]);
    if (q.rowCount === 0) return res.status(404).json({ error: 'Product not found' });
    res.json({ message: 'Product deleted successfully' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/stats', async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        COUNT(*)::int AS total_products,
        COALESCE(SUM(quantity),0)::int AS total_items,
        COUNT(DISTINCT category)::int AS categories,
        COALESCE(SUM(quantity * price),0)::numeric(14,2) AS total_value
      FROM products;
    `);
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
