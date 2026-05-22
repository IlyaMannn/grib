const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_DIR = path.join(__dirname, 'database');
const DB_PATH = process.env.DB_PATH || path.join(DB_DIR, 'gribpro.db');

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Ошибка подключения к БД:', err);
  } else {
    console.log('✅ Подключение к SQLite установлено');
  }
});

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

async function initDatabase() {
  // Enable foreign keys
  await run('PRAGMA foreign_keys = ON');

  // Users table
  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'receiver', 'dryer', 'seller')),
      phone TEXT,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Suppliers table
  await run(`
    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      phone TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Daily prices
  await run(`
    CREATE TABLE IF NOT EXISTS daily_prices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      grade INTEGER NOT NULL CHECK(grade IN (1, 2, 3)),
      price REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(date, grade)
    )
  `);

  // Receptions
  await run(`
    CREATE TABLE IF NOT EXISTS receptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      supplier_id INTEGER,
      grade1_weight REAL DEFAULT 0,
      grade2_weight REAL DEFAULT 0,
      grade3_weight REAL DEFAULT 0,
      total_amount REAL DEFAULT 0,
      notes TEXT,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // Cleanings
  await run(`
    CREATE TABLE IF NOT EXISTS cleanings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      grade1_before REAL DEFAULT 0,
      grade2_before REAL DEFAULT 0,
      grade3_before REAL DEFAULT 0,
      grade1_after REAL DEFAULT 0,
      grade2_after REAL DEFAULT 0,
      grade3_after REAL DEFAULT 0,
      grade4_weight REAL DEFAULT 0,
      waste_weight REAL DEFAULT 0,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // Cuttings
  await run(`
    CREATE TABLE IF NOT EXISTS cuttings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      grade1_weight REAL DEFAULT 0,
      grade2_weight REAL DEFAULT 0,
      grade3_weight REAL DEFAULT 0,
      grade4_weight REAL DEFAULT 0,
      total_weight REAL DEFAULT 0,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // Cold storage - FIXED: single row per date with proper tracking
  await run(`
    CREATE TABLE IF NOT EXISTS cold_storage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      grade1_weight REAL DEFAULT 0,
      grade2_weight REAL DEFAULT 0,
      grade3_weight REAL DEFAULT 0,
      grade4_weight REAL DEFAULT 0,
      total_weight REAL DEFAULT 0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Add unique constraint on date if not exists
  try {
    await run('CREATE UNIQUE INDEX IF NOT EXISTS idx_cold_storage_date ON cold_storage(date)');
  } catch (e) {
    // Index might already exist
  }

  // Initialize cold storage for today if not exists
  const today = new Date().toISOString().split('T')[0];
  const existing = await get('SELECT id FROM cold_storage WHERE date = ?', [today]);
  if (!existing) {
    await run('INSERT OR IGNORE INTO cold_storage (date, grade1_weight, grade2_weight, grade3_weight, grade4_weight, total_weight) VALUES (?, 0, 0, 0, 0, 0)', [today]);
  }

  // Dryer loads
  await run(`
    CREATE TABLE IF NOT EXISTS dryer_loads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      dryer_number INTEGER NOT NULL CHECK(dryer_number IN (1, 2)),
      grade1_trays INTEGER DEFAULT 0,
      grade2_trays INTEGER DEFAULT 0,
      grade3_trays INTEGER DEFAULT 0,
      grade4_trays INTEGER DEFAULT 0,
      total_trays INTEGER DEFAULT 0,
      status TEXT DEFAULT 'loading' CHECK(status IN ('loading', 'drying', 'completed')),
      start_time DATETIME,
      end_time DATETIME,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // Dryer outputs
  await run(`
    CREATE TABLE IF NOT EXISTS dryer_outputs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      dryer_number INTEGER NOT NULL,
      grade1_weight REAL DEFAULT 0,
      grade2_weight REAL DEFAULT 0,
      grade3_weight REAL DEFAULT 0,
      grade4_weight REAL DEFAULT 0,
      total_weight REAL DEFAULT 0,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // Packages
  await run(`
    CREATE TABLE IF NOT EXISTS packages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      package_number TEXT UNIQUE NOT NULL,
      date TEXT NOT NULL,
      grade INTEGER NOT NULL,
      initial_weight REAL NOT NULL,
      remaining_weight REAL NOT NULL,
      status TEXT DEFAULT 'active' CHECK(status IN ('active', 'sold', 'reserved')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Sales
  await run(`
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      sale_type TEXT NOT NULL CHECK(sale_type IN ('wholesale', 'retail')),
      buyer_name TEXT,
      buyer_phone TEXT,
      grade INTEGER NOT NULL,
      weight REAL NOT NULL,
      price_per_kg REAL NOT NULL,
      total_amount REAL NOT NULL,
      notes TEXT,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // Sales packages (link sales to packages)
  await run(`
    CREATE TABLE IF NOT EXISTS sale_packages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      package_id INTEGER NOT NULL,
      weight_taken REAL NOT NULL,
      FOREIGN KEY (sale_id) REFERENCES sales(id),
      FOREIGN KEY (package_id) REFERENCES packages(id)
    )
  `);

  // Shifts
  await run(`
    CREATE TABLE IF NOT EXISTS shifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      status TEXT DEFAULT 'open' CHECK(status IN ('open', 'closed')),
      closed_at DATETIME,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // Shift workers
  await run(`
    CREATE TABLE IF NOT EXISTS shift_workers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shift_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('receiver', 'cutter', 'cleaner', 'loader', 'collector', 'dryer')),
      FOREIGN KEY (shift_id) REFERENCES shifts(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Expenses
  await run(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('firewood', 'electricity', 'water', 'salary', 'other')),
      amount REAL NOT NULL,
      description TEXT,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    )
  `);

  // Settings
  await run(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Insert default admin
  const bcrypt = require('bcryptjs');
  const adminExists = await get('SELECT id FROM users WHERE role = ?', ['admin']);
  if (!adminExists) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await run(`
      INSERT INTO users (username, password, full_name, role)
      VALUES (?, ?, ?, ?)
    `, ['admin', hashedPassword, 'Администратор', 'admin']);
    console.log('✅ Создан пользователь admin / пароль: admin123');
  }

  // Insert default settings
  const defaultSettings = [
    ['receiver_salary', '1500'],
    ['cutter_rate', '5'],
    ['cleaner_rate', '3'],
    ['loader_rate', '15'],
    ['collector_rate', '7.5'],
    ['dryer_salary', '2000'],
    ['tray_capacity', '1.5'],
    ['min_dryer_batch', '200']
  ];

  for (const [key, value] of defaultSettings) {
    await run(`
      INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)
    `, [key, value]);
  }

  console.log('✅ База данных инициализирована');
}

module.exports = { db, run, get, all, initDatabase };
