const router = require('express').Router();
const multer = require('multer');
const { parse } = require('csv-parse/sync');
const XLSX = require('xlsx');
const pool = require('../db/pool');
const auth = require('../middleware/auth');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.use(auth);

router.post('/', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  let rows = [];
  const ext = req.file.originalname.split('.').pop().toLowerCase();

  try {
    if (ext === 'csv') {
      rows = parse(req.file.buffer.toString(), { columns: true, skip_empty_lines: true, trim: true });
    } else if (['xlsx', 'xls'].includes(ext)) {
      const wb = XLSX.read(req.file.buffer, { type: 'buffer', cellDates: true });
      rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { raw: false, dateNF: 'yyyy-mm-dd' });
    } else {
      return res.status(400).json({ error: 'Only CSV, XLSX, and XLS files are supported' });
    }
  } catch {
    return res.status(400).json({ error: 'Could not parse file — check the format' });
  }

  // Normalize column names (lowercase, underscores)
  rows = rows.map(r => {
    const normalized = {};
    Object.keys(r).forEach(k => { normalized[k.toLowerCase().replace(/\s+/g, '_')] = r[k]; });
    return normalized;
  });

  const dealers = (await pool.query('SELECT id, account_number, accrual_rate, coop_pct FROM dealers')).rows;
  const dealerMap = {};
  dealers.forEach(d => { dealerMap[d.account_number.trim().toLowerCase()] = d; });

  let imported = 0, skipped = 0;
  const log = [];
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    for (const row of rows) {
      const acct = (row.dealer_account || row.account || row.account_number || '').trim().toLowerCase();
      const dealer = dealerMap[acct];
      if (!dealer) {
        skipped++;
        log.push({ status: 'skipped', reason: `Account "${acct}" not found`, row });
        continue;
      }
      const sales = parseFloat(row.sales_amount || row.sales || 0);
      if (isNaN(sales) || sales < 0) {
        skipped++;
        log.push({ status: 'skipped', reason: 'Invalid sales amount', row });
        continue;
      }
      const date = row.date || new Date().toISOString().slice(0, 10);
      const description = row.description || row.desc || 'Sales import';
      const points = parseFloat((sales * dealer.accrual_rate).toFixed(2));
      const coop = parseFloat((sales * dealer.coop_pct / 100).toFixed(2));

      await client.query(
        `INSERT INTO transactions (dealer_id, date, description, sales_amount, points, coop_amount, type, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, 'earn', $7)`,
        [dealer.id, date, description, sales, points, coop, req.user.id]
      );
      imported++;
      log.push({ status: 'imported', dealer: dealer.account_number, sales, points, coop });
    }

    await client.query(
      'INSERT INTO import_logs (user_id, filename, rows_imported, rows_skipped) VALUES ($1, $2, $3, $4)',
      [req.user.id, req.file.originalname, imported, skipped]
    );
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    return res.status(500).json({ error: 'Import failed: ' + e.message });
  } finally {
    client.release();
  }

  res.json({ imported, skipped, log });
});

module.exports = router;
