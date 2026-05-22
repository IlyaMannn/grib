const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const supplierRoutes = require('./routes/suppliers');
const priceRoutes = require('./routes/prices');
const receptionRoutes = require('./routes/receptions');
const cleaningRoutes = require('./routes/cleanings');
const cuttingRoutes = require('./routes/cuttings');
const dryerRoutes = require('./routes/dryers');
const warehouseRoutes = require('./routes/warehouse');
const salesRoutes = require('./routes/sales');
const shiftRoutes = require('./routes/shifts');
const expenseRoutes = require('./routes/expenses');
const reportRoutes = require('./routes/reports');
const settingsRoutes = require('./routes/settings');

const { initDatabase } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/prices', priceRoutes);
app.use('/api/receptions', receptionRoutes);
app.use('/api/cleanings', cleaningRoutes);
app.use('/api/cuttings', cuttingRoutes);
app.use('/api/dryers', dryerRoutes);
app.use('/api/warehouse', warehouseRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/shifts', shiftRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingsRoutes);

// Serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Initialize database and start server
initDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`🍄 ГрибПро сервер запущен на порту ${PORT}`);
    console.log(`📱 Откройте http://localhost:${PORT} в браузере`);
  });
}).catch(err => {
  console.error('Ошибка инициализации БД:', err);
  process.exit(1);
});
