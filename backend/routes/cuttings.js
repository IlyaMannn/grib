const express = require('express');
const { run, get, all } = require('../database');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const cuttings = await all(`
      SELECT c.*, u.full_name as created_by_name
      FROM cuttings c
      LEFT JOIN users u ON c.created_by = u.id
      WHERE c.date = ?
      ORDER BY c.created_at DESC
    `, [targetDate]);

    res.json(cuttings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { date, grade1_weight, grade2_weight, grade3_weight, grade4_weight } = req.body;
    const total_weight = (grade1_weight || 0) + (grade2_weight || 0) + (grade3_weight || 0) + (grade4_weight || 0);

    const result = await run(`
      INSERT INTO cuttings (date, grade1_weight, grade2_weight, grade3_weight, grade4_weight, total_weight, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [date, grade1_weight || 0, grade2_weight || 0, grade3_weight || 0, grade4_weight || 0, total_weight, req.user.id]);

    // Update cold storage (subtract)
    await run(`
      UPDATE cold_storage SET
        grade1_weight = MAX(0, grade1_weight - ?),
        grade2_weight = MAX(0, grade2_weight - ?),
        grade3_weight = MAX(0, grade3_weight - ?),
        grade4_weight = MAX(0, grade4_weight - ?),
        total_weight = MAX(0, total_weight - ?),
        updated_at = CURRENT_TIMESTAMP
      WHERE date = ?
    `, [grade1_weight || 0, grade2_weight || 0, grade3_weight || 0, grade4_weight || 0, total_weight, date]);

    res.status(201).json({ id: result.id, message: 'Нарезка записана' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
