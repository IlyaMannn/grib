const express = require('express');
const bcrypt = require('bcryptjs');
const { run, get, all } = require('../database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const router = express.Router();

router.use(authenticateToken);

// Get all users (admin only)
router.get('/', requireRole('admin'), async (req, res) => {
  try {
    const users = await all('SELECT id, username, full_name, role, phone, is_active, created_at FROM users ORDER BY full_name');
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create user (admin only)
router.post('/', requireRole('admin'), async (req, res) => {
  try {
    const { username, password, full_name, role, phone } = req.body;

    if (!username || !password || !full_name || !role) {
      return res.status(400).json({ error: 'Заполните все обязательные поля' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await run(`
      INSERT INTO users (username, password, full_name, role, phone)
      VALUES (?, ?, ?, ?, ?)
    `, [username, hashedPassword, full_name, role, phone]);

    res.status(201).json({ id: result.id, message: 'Пользователь создан' });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      return res.status(400).json({ error: 'Пользователь с таким логином уже существует' });
    }
    res.status(500).json({ error: error.message });
  }
});

// Update user (admin only)
router.put('/:id', requireRole('admin'), async (req, res) => {
  try {
    const { full_name, role, phone, is_active, username } = req.body;

    // Check if trying to deactivate last admin
    if (is_active === 0 || is_active === false) {
      const userToUpdate = await get('SELECT role FROM users WHERE id = ?', [req.params.id]);
      if (userToUpdate && userToUpdate.role === 'admin') {
        const adminCount = await get('SELECT COUNT(*) as count FROM users WHERE role = ? AND is_active = 1', ['admin']);
        if (adminCount.count <= 1) {
          return res.status(400).json({ error: 'Нельзя деактивировать последнего администратора' });
        }
      }
    }

    await run(`
      UPDATE users SET full_name = ?, role = ?, phone = ?, is_active = ?, username = ?
      WHERE id = ?
    `, [full_name, role, phone, is_active ? 1 : 0, username, req.params.id]);

    res.json({ message: 'Пользователь обновлён' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete user (admin only)
router.delete('/:id', requireRole('admin'), async (req, res) => {
  try {
    const user = await get('SELECT role FROM users WHERE id = ?', [req.params.id]);
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    if (user.role === 'admin') {
      const adminCount = await get('SELECT COUNT(*) as count FROM users WHERE role = ? AND is_active = 1', ['admin']);
      if (adminCount.count <= 1) {
        return res.status(400).json({ error: 'Нельзя удалить последнего администратора' });
      }
    }

    await run('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ message: 'Пользователь удалён' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reset password (admin only)
router.post('/:id/reset-password', requireRole('admin'), async (req, res) => {
  try {
    const { new_password } = req.body;
    const hashedPassword = await bcrypt.hash(new_password, 10);
    await run('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, req.params.id]);
    res.json({ message: 'Пароль изменён' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
