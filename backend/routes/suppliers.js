const express = require('express');
const { run, get, all } = require('../database');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const suppliers = await all('SELECT * FROM suppliers ORDER BY full_name');
    res.json(suppliers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { full_name, phone, notes } = req.body;
    const result = await run(`
      INSERT INTO suppliers (full_name, phone, notes)
      VALUES (?, ?, ?)
    `, [full_name, phone, notes]);
    res.status(201).json({ id: result.id, message: 'Поставщик добавлен' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { full_name, phone, notes } = req.body;
    await run(`
      UPDATE suppliers SET full_name = ?, phone = ?, notes = ?
      WHERE id = ?
    `, [full_name, phone, notes, req.params.id]);
    res.json({ message: 'Поставщик обновлён' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get supplier history
router.get('/:id/history', async (req, res) => {
  try {
    const history = await all(`
      SELECT r.*, s.full_name as supplier_name
      FROM receptions r
      JOIN suppliers s ON r.supplier_id = s.id
      WHERE r.supplier_id = ?
      ORDER BY r.date DESC
    `, [req.params.id]);
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
