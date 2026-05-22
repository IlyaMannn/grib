const express = require('express');
const { run, get, all } = require('../database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const router = express.Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const prices = await all(`
      SELECT * FROM daily_prices WHERE date = ? ORDER BY grade
    `, [targetDate]);

    res.json(prices);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', requireRole('admin'), async (req, res) => {
  try {
    const { date, grade, price } = req.body;
    await run(`
      INSERT OR REPLACE INTO daily_prices (date, grade, price)
      VALUES (?, ?, ?)
    `, [date, grade, price]);
    res.json({ message: 'Цена установлена' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
