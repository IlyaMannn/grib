const express = require('express');
const { run, get, all } = require('../database');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const receptions = await all(`
      SELECT r.*, s.full_name as supplier_name, u.full_name as created_by_name
      FROM receptions r
      LEFT JOIN suppliers s ON r.supplier_id = s.id
      LEFT JOIN users u ON r.created_by = u.id
      WHERE r.date = ?
      ORDER BY r.created_at DESC
    `, [targetDate]);

    res.json(receptions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { date, supplier_id, grade1_weight, grade2_weight, grade3_weight, notes } = req.body;

    // Get prices for calculation
    const prices = await all('SELECT * FROM daily_prices WHERE date = ?', [date]);
    const priceMap = {};
    prices.forEach(p => priceMap[p.grade] = p.price);

    const total_amount = 
      (grade1_weight || 0) * (priceMap[1] || 0) +
      (grade2_weight || 0) * (priceMap[2] || 0) +
      (grade3_weight || 0) * (priceMap[3] || 0);

    const result = await run(`
      INSERT INTO receptions (date, supplier_id, grade1_weight, grade2_weight, grade3_weight, total_amount, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [date, supplier_id, grade1_weight || 0, grade2_weight || 0, grade3_weight || 0, total_amount, notes, req.user.id]);

    res.status(201).json({ id: result.id, total_amount, message: 'Приёмка записана' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
