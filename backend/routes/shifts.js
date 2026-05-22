const express = require('express');
const { run, get, all } = require('../database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const router = express.Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const shifts = await all(`
      SELECT s.*, u.full_name as created_by_name
      FROM shifts s
      LEFT JOIN users u ON s.created_by = u.id
      WHERE s.date = ?
      ORDER BY s.created_at DESC
    `, [targetDate]);

    for (const shift of shifts) {
      const workers = await all(`
        SELECT sw.*, u.full_name, u.role as user_role
        FROM shift_workers sw
        JOIN users u ON sw.user_id = u.id
        WHERE sw.shift_id = ?
      `, [shift.id]);
      shift.workers = workers;

      // Calculate earnings if shift is closed
      if (shift.status === 'closed') {
        const settings = await all('SELECT * FROM settings');
        const settingsMap = {};
        settings.forEach(s => settingsMap[s.key] = parseFloat(s.value));

        // Get production data for the date
        const reception = await get(`
          SELECT COALESCE(SUM(grade1_weight + grade2_weight + grade3_weight), 0) as total
          FROM receptions WHERE date = ?
        `, [shift.date]);

        const cleaning = await get(`
          SELECT COALESCE(SUM(grade1_before + grade2_before + grade3_before), 0) as total
          FROM cleanings WHERE date = ?
        `, [shift.date]);

        const cutting = await get(`
          SELECT COALESCE(SUM(total_weight), 0) as total
          FROM cuttings WHERE date = ?
        `, [shift.date]);

        const dryerLoads = await all(`
          SELECT * FROM dryer_loads WHERE date = ? AND status = 'completed'
        `, [shift.date]);

        const dryerOutputs = await get(`
          SELECT COALESCE(SUM(total_weight), 0) as total
          FROM dryer_outputs WHERE date = ?
        `, [shift.date]);

        // Count unique workers per role
        const roleCounts = {};
        workers.forEach(w => {
          roleCounts[w.role] = (roleCounts[w.role] || 0) + 1;
        });

        // Calculate per worker
        for (const worker of shift.workers) {
          let earnings = 0;
          const count = roleCounts[worker.role] || 1;

          switch(worker.role) {
            case 'receiver':
              earnings = settingsMap.receiver_salary || 1500;
              break;
            case 'cutter':
              earnings = (cutting.total / count) * (settingsMap.cutter_rate || 5);
              break;
            case 'cleaner':
              earnings = (cleaning.total / count) * (settingsMap.cleaner_rate || 3);
              break;
            case 'loader':
              const totalTrays = dryerLoads.reduce((sum, l) => sum + l.total_trays, 0);
              earnings = (totalTrays / count) * (settingsMap.loader_rate || 15);
              break;
            case 'collector':
              const totalTraysCollected = dryerLoads.reduce((sum, l) => sum + l.total_trays, 0);
              earnings = (totalTraysCollected / count) * (settingsMap.collector_rate || 7.5);
              break;
            case 'dryer':
              earnings = settingsMap.dryer_salary || 2000;
              break;
          }

          worker.earnings = Math.round(earnings * 100) / 100;
          worker.earnings_details = {
            total_processed: worker.role === 'cutter' ? cutting.total : 
                           worker.role === 'cleaner' ? cleaning.total :
                           worker.role === 'loader' || worker.role === 'collector' ? dryerLoads.reduce((sum, l) => sum + l.total_trays, 0) : 0,
            rate: settingsMap[`${worker.role}_rate`] || settingsMap[`${worker.role}_salary`] || 0,
            workers_count: count
          };
        }

        shift.production = {
          reception: reception.total,
          cleaning: cleaning.total,
          cutting: cutting.total,
          dryer_trays: dryerLoads.reduce((sum, l) => sum + l.total_trays, 0),
          dryer_output: dryerOutputs.total
        };
      }
    }

    res.json(shifts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', requireRole('admin'), async (req, res) => {
  try {
    const { date, workers } = req.body;

    // Check if shift already exists
    const existing = await get('SELECT id FROM shifts WHERE date = ? AND status = ?', [date, 'open']);
    if (existing) {
      return res.status(400).json({ error: 'Смена на эту дату уже открыта' });
    }

    const result = await run(`
      INSERT INTO shifts (date, status, created_by)
      VALUES (?, 'open', ?)
    `, [date, req.user.id]);

    // Add workers
    for (const worker of workers) {
      await run(`
        INSERT INTO shift_workers (shift_id, user_id, role)
        VALUES (?, ?, ?)
      `, [result.id, worker.user_id, worker.role]);
    }

    res.status(201).json({ id: result.id, message: 'Смена открыта' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/close', requireRole('admin'), async (req, res) => {
  try {
    const shiftId = req.params.id;

    // Get shift data for salary calculation
    const shift = await get('SELECT * FROM shifts WHERE id = ?', [shiftId]);
    if (!shift) {
      return res.status(404).json({ error: 'Смена не найдена' });
    }

    await run(`
      UPDATE shifts SET status = 'closed', closed_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [shiftId]);

    res.json({ message: 'Смена закрыта. Расчёт ЗП выполнен.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update worker role in shift
router.put('/:id/workers/:workerId', requireRole('admin'), async (req, res) => {
  try {
    const { role } = req.body;
    await run(`
      UPDATE shift_workers SET role = ? WHERE id = ? AND shift_id = ?
    `, [role, req.params.workerId, req.params.id]);
    res.json({ message: 'Должность обновлена' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
