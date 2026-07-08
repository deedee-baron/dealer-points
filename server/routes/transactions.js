const router = require('express').Router();
const pool = require('../db/pool');
const auth = require('../middleware/auth');

router.use(auth);

// Get transactions for a dealer
router.get('/dealer/:dealerId', async (req, res) => {
  const result = await pool.query(
    'SELECT * FROM transactions WHERE dealer_id = $1 ORDER BY date DESC, created_at DESC',
    [req.params.dealerId]
  );
  res.json(result.rows);
});

// Record a redemption
router.post('/redeem', async (req, res) => {
  const { dealer_id, points, coop_amount, description, date } = req.body;
  if (!dealer_id || !points) return res.status(400).json({ error: 'dealer_id and points required' });
  const result = await pool.query(
    `INSERT INTO transactions (dealer_id, date, description, sales_amount, points, coop_amount, type, created_by)
     VALUES ($1, $2, $3, 0, $4, $5, 'redeem', $6) RETURNING *`,
    [dealer_id, date || new Date().toISOString().slice(0, 10), description || 'Redemption', -Math.abs(points), -Math.abs(coop_amount || 0), req.user.id]
  );
  res.status(201).json(result.rows[0]);
});

// Download statement as CSV
router.get('/statement/:dealerId', async (req, res) => {
  const dealer = (await pool.query('SELECT * FROM dealers WHERE id = $1', [req.params.dealerId])).rows[0];
  if (!dealer) return res.status(404).json({ error: 'Dealer not found' });

  const txns = (await pool.query(
    'SELECT * FROM transactions WHERE dealer_id = $1 ORDER BY date ASC',
    [dealer.id]
  )).rows;

  let ptsBal = 0, coopBal = 0, salesTotal = 0;
  let csv = `Points & Coop Statement\r\n`;
  csv += `Dealer,${dealer.name}\r\n`;
  csv += `Account,${dealer.account_number}\r\n`;
  csv += `Accrual rate,${dealer.accrual_rate} pts per $1\r\n`;
  csv += `Coop rate,${dealer.coop_pct}%\r\n`;
  csv += `Generated,${new Date().toLocaleDateString()}\r\n\r\n`;
  csv += `Date,Description,Sales Amount,Points,Coop,Type,Running Points,Running Coop\r\n`;

  txns.forEach(t => {
    ptsBal += parseFloat(t.points);
    coopBal += parseFloat(t.coop_amount);
    salesTotal += parseFloat(t.sales_amount);
    csv += `${t.date},"${t.description}",${parseFloat(t.sales_amount).toFixed(2)},${parseFloat(t.points).toFixed(2)},${parseFloat(t.coop_amount).toFixed(2)},${t.type},${ptsBal.toFixed(2)},${coopBal.toFixed(2)}\r\n`;
  });

  csv += `\r\nTOTAL,,${salesTotal.toFixed(2)},${ptsBal.toFixed(2)},${coopBal.toFixed(2)},,,\r\n`;

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${dealer.account_number}_statement_${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(csv);
});

module.exports = router;
