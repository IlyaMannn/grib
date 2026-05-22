const express = require('express');
const { run, get, all } = require('../database');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

router.use(authenticateToken);

router.get('/loads', async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const loads = await all(`
      SELECT dl.*, u.full_name as created_by_name
      FROM dryer_loads dl
      LEFT JOIN users u ON dl.created_by = u.id
      WHERE dl.date = ?
      ORDER BY dl.dryer_number
    `, [targetDate]);

    res.json(loads);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/loads', async (req, res) => {
  try {
    const { date, dryer_number, grade1_trays, grade2_trays, grade3_trays, grade4_trays } = req.body;
    const total_trays = (grade1_trays || 0) + (grade2_trays || 0) + (grade3_trays || 0) + (grade4_trays || 0);

    const result = await run(`
      INSERT INTO dryer_loads (date, dryer_number, grade1_trays, grade2_trays, grade3_trays, grade4_trays, total_trays, status, start_time, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'drying', CURRENT_TIMESTAMP, ?)
    `, [date, dryer_number, grade1_trays || 0, grade2_trays || 0, grade3_trays || 0, grade4_trays || 0, total_trays, req.user.id]);

    res.status(201).json({ id: result.id, message: 'Сушилка загружена' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/loads/:id/complete', async (req, res) => {
  try {
    const { id } = req.params;
    await run(`
      UPDATE dryer_loads SET status = 'completed', end_time = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [id]);
    res.json({ message: 'Сушка завершена' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/outputs', async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const outputs = await all(`
      SELECT do.*, u.full_name as created_by_name
      FROM dryer_outputs do
      LEFT JOIN users u ON do.created_by = u.id
      WHERE do.date = ?
      ORDER BY do.dryer_number
    `, [targetDate]);

    res.json(outputs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/outputs', async (req, res) => {
  try {
    const { date, dryer_number, grade1_weight, grade2_weight, grade3_weight, grade4_weight } = req.body;
    const total_weight = (grade1_weight || 0) + (grade2_weight || 0) + (grade3_weight || 0) + (grade4_weight || 0);

    const result = await run(`
      INSERT INTO dryer_outputs (date, dryer_number, grade1_weight, grade2_weight, grade3_weight, grade4_weight, total_weight, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [date, dryer_number, grade1_weight || 0, grade2_weight || 0, grade3_weight || 0, grade4_weight || 0, total_weight, req.user.id]);

    // Create packages for warehouse
    const grades = [
      { grade: 1, weight: grade1_weight || 0 },
      { grade: 2, weight: grade2_weight || 0 },
      { grade: 3, weight: grade3_weight || 0 },
      { grade: 4, weight: grade4_weight || 0 }
    ];

    for (const g of grades) {
      if (g.weight > 0) {
        const maxWeight = 10; // max 10kg per package
        let remaining = g.weight;
        let packageNum = 1;

        while (remaining > 0) {
          const pkgWeight = Math.min(remaining, maxWeight);
          const pkgNum = `${date}-${g.grade}-${packageNum}`;

          await run(`
            INSERT INTO packages (package_number, date, grade, initial_weight, remaining_weight)
            VALUES (?, ?, ?, ?, ?)
          `, [pkgNum, date, g.grade, pkgWeight, pkgWeight]);

          remaining -= pkgWeight;
          packageNum++;
        }
      }
    }

    res.status(201).json({ id: result.id, message: 'Выгрузка записана, пакеты созданы' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
