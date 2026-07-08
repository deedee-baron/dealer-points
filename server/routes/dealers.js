const router = require('express').Router();
const pool = require('../db/pool');
const auth = require('../middleware/auth');

router.use(auth);

// List all dealers with balance summaries
router.get('/', async (req, res) => {
  const result = await pool.query(`
    SELECT d.*,
      COALESCE(SUM(t.points), 0)       AS points_balance,
      COALESCE(SUM(t.coop_amount), 0)  AS coop_balance,
      COALESCE(SUM(CASE WHEN t.type='earn' THEN t.sales_amount ELSE 0 END), 0) AS total_sales
    FROM dealers d
    LEFT JOIN transactions t ON t.dealer_id = d.id
    GROUP BY d.id
    ORDER BY d.name
  `);
  res.json(result.rows);
});

// Get single dealer
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const result = await pool.query('SELECT * FROM dealers WHERE id = $1', [id]);
  if (!result.rows.length) return res.status(404).json({ error: 'Dealer not found' });
  res.json(result.rows[0]);
});

// Create dealer
router.post('/', async (req, res) => {
  const { name, account_number, accrual_rate, coop_pct } = req.body;
  if (!name || !account_number) return res.status(400).json({ error: 'Name and account number required' });
  try {
    const result = await pool.query(
      'INSERT INTO dealers (name, account_number, accrual_rate, coop_pct) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, account_number, accrual_rate || 1.0, coop_pct || 2.0]
    );
    res.status(201).json(result.rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Account number already exists' });
    res.status(500).json({ error: 'Server error' });
  }
});

// Update dealer
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { name, account_number, accrual_rate, coop_pct } = req.body;
  const result = await pool.query(
    'UPDATE dealers SET name=$1, account_number=$2, accrual_rate=$3, coop_pct=$4 WHERE id=$5 RETURNING *',
    [name, account_number, accrual_rate, coop_pct, id]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Dealer not found' });
  res.json(result.rows[0]);
});

// Delete dealer
router.delete('/:id', async (req, res) => {
  await pool.query('DELETE FROM dealers WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

module.exports = router;
