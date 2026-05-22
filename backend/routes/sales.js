const express = require('express');
const { run, get, all } = require('../database');
const { authenticateToken } = require('../middleware/auth');
const router = express.Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const { date, start_date, end_date } = req.query;
    let query = `
      SELECT s.*, u.full_name as created_by_name
      FROM sales s
      LEFT JOIN users u ON s.created_by = u.id
      WHERE 1=1
    `;
    const params = [];

    if (date) {
      query += ' AND s.date = ?';
      params.push(date);
    } else if (start_date && end_date) {
      query += ' AND s.date BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }

    query += ' ORDER BY s.created_at DESC';

    const sales = await all(query, params);
    res.json(sales);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { date, sale_type, buyer_name, buyer_phone, grade, weight, price_per_kg, notes } = req.body;
    const total_amount = weight * price_per_kg;

    // Check warehouse availability
    const packages = await all(`
      SELECT * FROM packages 
      WHERE grade = ? AND status = 'active' AND remaining_weight > 0
      ORDER BY date ASC, remaining_weight ASC, package_number DESC
    `, [grade]);

    let remainingToSell = weight;
    const usedPackages = [];

    for (const pkg of packages) {
      if (remainingToSell <= 0) break;

      const takeFromPkg = Math.min(remainingToSell, pkg.remaining_weight);
      remainingToSell -= takeFromPkg;

      usedPackages.push({
        package_id: pkg.id,
        weight_taken: takeFromPkg,
        remaining: pkg.remaining_weight - takeFromPkg
      });
    }

    if (remainingToSell > 0) {
      return res.status(400).json({ 
        error: `Недостаточно гриба ${grade} сорта на складе. Доступно: ${(weight - remainingToSell).toFixed(2)} кг` 
      });
    }

    // Create sale
    const result = await run(`
      INSERT INTO sales (date, sale_type, buyer_name, buyer_phone, grade, weight, price_per_kg, total_amount, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [date, sale_type, buyer_name, buyer_phone, grade, weight, price_per_kg, total_amount, notes, req.user.id]);

    // Update packages
    for (const used of usedPackages) {
      await run(`
        UPDATE packages SET remaining_weight = ?, status = CASE WHEN ? <= 0 THEN 'sold' ELSE 'active' END
        WHERE id = ?
      `, [used.remaining, used.remaining, used.package_id]);

      await run(`
        INSERT INTO sale_packages (sale_id, package_id, weight_taken)
        VALUES (?, ?, ?)
      `, [result.id, used.package_id, used.weight_taken]);
    }

    res.status(201).json({ id: result.id, total_amount, message: 'Продажа записана' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
