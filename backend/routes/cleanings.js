const express = require('express');
const { run, get, all } = require('../database');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

router.use(authenticateToken);

// Get cleanings for date
router.get('/', async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const cleanings = await all(`
      SELECT c.*, u.full_name as created_by_name
      FROM cleanings c
      LEFT JOIN users u ON c.created_by = u.id
      WHERE c.date = ?
      ORDER BY c.created_at DESC
    `, [targetDate]);

    res.json(cleanings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create cleaning - FIXED: proper waste calculation, proper cold storage update
router.post('/', async (req, res) => {
  try {
    const { date, grade1_before, grade2_before, grade3_before, grade1_after, grade2_after, grade3_after, grade4_weight, waste_weight } = req.body;

    // Validation: after cannot be more than before
    if (grade1_after > grade1_before || grade2_after > grade2_before || grade3_after > grade3_before) {
      return res.status(400).json({ error: 'Вес после очистки не может быть больше веса до очистки' });
    }

    // Validation: waste + grade4 + after should equal before (with small tolerance)
    const totalBefore = (grade1_before || 0) + (grade2_before || 0) + (grade3_before || 0);
    const totalAfter = (grade1_after || 0) + (grade2_after || 0) + (grade3_after || 0) + (grade4_weight || 0) + (waste_weight || 0);

    if (Math.abs(totalBefore - totalAfter) > 0.1) {
      return res.status(400).json({ 
        error: `Несходится баланс: до=${totalBefore.toFixed(2)}, после=${totalAfter.toFixed(2)}. Разница: ${(totalBefore - totalAfter).toFixed(2)} кг` 
      });
    }

    const result = await run(`
      INSERT INTO cleanings (date, grade1_before, grade2_before, grade3_before, grade1_after, grade2_after, grade3_after, grade4_weight, waste_weight, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [date, grade1_before || 0, grade2_before || 0, grade3_before || 0, grade1_after || 0, grade2_after || 0, grade3_after || 0, grade4_weight || 0, waste_weight || 0, req.user.id]);

    // Update cold storage - FIXED: use proper INSERT OR REPLACE
    const totalClean = (grade1_after || 0) + (grade2_after || 0) + (grade3_after || 0) + (grade4_weight || 0);

    // Check if row exists for this date
    const existing = await get('SELECT id FROM cold_storage WHERE date = ?', [date]);

    if (existing) {
      // Update existing
      await run(`
        UPDATE cold_storage SET
          grade1_weight = grade1_weight + ?,
          grade2_weight = grade2_weight + ?,
          grade3_weight = grade3_weight + ?,
          grade4_weight = grade4_weight + ?,
          total_weight = total_weight + ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE date = ?
      `, [grade1_after || 0, grade2_after || 0, grade3_after || 0, grade4_weight || 0, totalClean, date]);
    } else {
      // Insert new
      await run(`
        INSERT INTO cold_storage (date, grade1_weight, grade2_weight, grade3_weight, grade4_weight, total_weight)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [date, grade1_after || 0, grade2_after || 0, grade3_after || 0, grade4_weight || 0, totalClean]);
    }

    res.status(201).json({ 
      id: result.id, 
      message: 'Очистка записана',
      waste_percent: totalBefore > 0 ? ((waste_weight || 0) / totalBefore * 100).toFixed(2) : 0
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get available reception data for cleaning reference
router.get('/reception-data/:date', async (req, res) => {
  try {
    const { date } = req.params;

    // Get total reception for the date
    const reception = await get(`
      SELECT 
        COALESCE(SUM(grade1_weight), 0) as grade1,
        COALESCE(SUM(grade2_weight), 0) as grade2,
        COALESCE(SUM(grade3_weight), 0) as grade3,
        COALESCE(SUM(grade1_weight + grade2_weight + grade3_weight), 0) as total
      FROM receptions WHERE date = ?
    `, [date]);

    // Get already cleaned amounts for this date
    const cleaned = await get(`
      SELECT 
        COALESCE(SUM(grade1_before), 0) as grade1,
        COALESCE(SUM(grade2_before), 0) as grade2,
        COALESCE(SUM(grade3_before), 0) as grade3
      FROM cleanings WHERE date = ?
    `, [date]);

    res.json({
      reception: {
        grade1: reception.grade1,
        grade2: reception.grade2,
        grade3: reception.grade3,
        total: reception.total
      },
      already_cleaned: {
        grade1: cleaned.grade1,
        grade2: cleaned.grade2,
        grade3: cleaned.grade3
      },
      available: {
        grade1: Math.max(0, reception.grade1 - cleaned.grade1),
        grade2: Math.max(0, reception.grade2 - cleaned.grade2),
        grade3: Math.max(0, reception.grade3 - cleaned.grade3),
        total: Math.max(0, reception.total - cleaned.grade1 - cleaned.grade2 - cleaned.grade3)
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
