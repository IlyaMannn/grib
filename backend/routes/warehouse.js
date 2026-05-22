const express = require('express');
const { run, get, all } = require('../database');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const packages = await all(`
      SELECT * FROM packages 
      WHERE status = 'active' AND remaining_weight > 0
      ORDER BY date, grade, package_number
    `);

    // Group by grade
    const summary = {};
    packages.forEach(p => {
      if (!summary[p.grade]) {
        summary[p.grade] = { total: 0, count: 0 };
      }
      summary[p.grade].total += p.remaining_weight;
      summary[p.grade].count++;
    });

    res.json({ packages, summary });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/cold', async (req, res) => {
  try {
    const cold = await all('SELECT * FROM cold_storage ORDER BY date DESC LIMIT 1');
    res.json(cold[0] || { grade1_weight: 0, grade2_weight: 0, grade3_weight: 0, grade4_weight: 0, total_weight: 0 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
