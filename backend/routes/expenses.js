const express = require('express');
const { run, get, all } = require('../database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const router = express.Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const { start_date, end_date, type } = req.query;
    let query = `
      SELECT e.*, u.full_name as created_by_name
      FROM expenses e
      LEFT JOIN users u ON e.created_by = u.id
      WHERE 1=1
    `;
    const params = [];

    if (start_date && end_date) {
      query += ' AND e.date BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }
    if (type) {
      query += ' AND e.type = ?';
      params.push(type);
    }

    query += ' ORDER BY e.date DESC';

    const expenses = await all(query, params);
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', requireRole('admin'), async (req, res) => {
  try {
    const { date, type, amount, description } = req.body;

    const result = await run(`
      INSERT INTO expenses (date, type, amount, description, created_by)
      VALUES (?, ?, ?, ?, ?)
    `, [date, type, amount, description, req.user.id]);

    res.status(201).json({ id: result.id, message: 'Расход добавлен' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
