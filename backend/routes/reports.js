const express = require('express');
const { get, all } = require('../database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const router = express.Router();

router.use(authenticateToken);

// Daily summary
router.get('/daily', async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    // Reception data
    const reception = await get(`
      SELECT 
        COALESCE(SUM(grade1_weight), 0) as grade1,
        COALESCE(SUM(grade2_weight), 0) as grade2,
        COALESCE(SUM(grade3_weight), 0) as grade3,
        COALESCE(SUM(total_amount), 0) as total_cost
      FROM receptions WHERE date = ?
    `, [targetDate]);

    // Cleaning data
    const cleaning = await get(`
      SELECT 
        COALESCE(SUM(grade1_before), 0) as before1,
        COALESCE(SUM(grade2_before), 0) as before2,
        COALESCE(SUM(grade3_before), 0) as before3,
        COALESCE(SUM(grade1_after), 0) as after1,
        COALESCE(SUM(grade2_after), 0) as after2,
        COALESCE(SUM(grade3_after), 0) as after3,
        COALESCE(SUM(grade4_weight), 0) as grade4,
        COALESCE(SUM(waste_weight), 0) as waste
      FROM cleanings WHERE date = ?
    `, [targetDate]);

    // Cutting data
    const cutting = await get(`
      SELECT 
        COALESCE(SUM(grade1_weight), 0) as grade1,
        COALESCE(SUM(grade2_weight), 0) as grade2,
        COALESCE(SUM(grade3_weight), 0) as grade3,
        COALESCE(SUM(grade4_weight), 0) as grade4,
        COALESCE(SUM(total_weight), 0) as total
      FROM cuttings WHERE date = ?
    `, [targetDate]);

    // Dryer output
    const dryer = await get(`
      SELECT 
        COALESCE(SUM(grade1_weight), 0) as grade1,
        COALESCE(SUM(grade2_weight), 0) as grade2,
        COALESCE(SUM(grade3_weight), 0) as grade3,
        COALESCE(SUM(grade4_weight), 0) as grade4,
        COALESCE(SUM(total_weight), 0) as total
      FROM dryer_outputs WHERE date = ?
    `, [targetDate]);

    // Sales
    const sales = await get(`
      SELECT 
        COALESCE(SUM(total_amount), 0) as revenue,
        COALESCE(SUM(CASE WHEN sale_type = 'wholesale' THEN total_amount ELSE 0 END), 0) as wholesale,
        COALESCE(SUM(CASE WHEN sale_type = 'retail' THEN total_amount ELSE 0 END), 0) as retail
      FROM sales WHERE date = ?
    `, [targetDate]);

    // Expenses
    const expenses = await get(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM expenses WHERE date = ?
    `, [targetDate]);

    res.json({
      date: targetDate,
      reception,
      cleaning,
      cutting,
      dryer,
      sales,
      expenses: expenses.total,
      profit: sales.revenue - expenses.total
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Period report
router.get('/period', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    const receptions = await all(`
      SELECT date,
        SUM(grade1_weight) as g1, SUM(grade2_weight) as g2, SUM(grade3_weight) as g3,
        SUM(total_amount) as cost
      FROM receptions WHERE date BETWEEN ? AND ?
      GROUP BY date ORDER BY date
    `, [start_date, end_date]);

    const sales = await all(`
      SELECT date,
        SUM(total_amount) as revenue,
        SUM(CASE WHEN sale_type = 'wholesale' THEN total_amount ELSE 0 END) as wholesale,
        SUM(CASE WHEN sale_type = 'retail' THEN total_amount ELSE 0 END) as retail
      FROM sales WHERE date BETWEEN ? AND ?
      GROUP BY date ORDER BY date
    `, [start_date, end_date]);

    const expenses = await all(`
      SELECT date, type, SUM(amount) as amount
      FROM expenses WHERE date BETWEEN ? AND ?
      GROUP BY date, type ORDER BY date
    `, [start_date, end_date]);

    res.json({ receptions, sales, expenses });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Cost calculation
router.get('/cost', async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    // Get dryer output for the date
    const dryerOutput = await get(`
      SELECT COALESCE(SUM(total_weight), 0) as total_dry
      FROM dryer_outputs WHERE date = ?
    `, [targetDate]);

    if (dryerOutput.total_dry === 0) {
      return res.json({ message: 'Нет данных о сушке за этот день' });
    }

    // Daily expenses (salaries)
    const dailyExpenses = await get(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM expenses WHERE date = ? AND type = 'salary'
    `, [targetDate]);

    // Monthly expenses (firewood, electricity, water) - distributed by days with production
    const monthStart = targetDate.substring(0, 7) + '-01';
    const monthlyExpenses = await get(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM expenses 
      WHERE date >= ? AND date <= ? AND type IN ('firewood', 'electricity', 'water')
    `, [monthStart, targetDate]);

    // Count production days in month
    const productionDays = await get(`
      SELECT COUNT(DISTINCT date) as days
      FROM dryer_outputs WHERE date >= ? AND date <= ?
    `, [monthStart, targetDate]);

    const dailyShareOfMonthly = productionDays.days > 0 ? monthlyExpenses.total / productionDays.days : 0;
    const totalCost = dailyExpenses.total + dailyShareOfMonthly;
    const costPerKg = totalCost / dryerOutput.total_dry;

    res.json({
      date: targetDate,
      dry_output: dryerOutput.total_dry,
      daily_expenses: dailyExpenses.total,
      monthly_share: dailyShareOfMonthly,
      total_cost: totalCost,
      cost_per_kg: costPerKg,
      production_days: productionDays.days
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Warehouse report
router.get('/warehouse', async (req, res) => {
  try {
    const packages = await all(`
      SELECT grade, COUNT(*) as package_count, SUM(remaining_weight) as total_weight
      FROM packages WHERE status = 'active' AND remaining_weight > 0
      GROUP BY grade
    `);

    const total = await get(`
      SELECT SUM(remaining_weight) as total_weight, COUNT(*) as total_packages
      FROM packages WHERE status = 'active' AND remaining_weight > 0
    `);

    res.json({ by_grade: packages, total });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
