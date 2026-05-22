const jwt = require('jsonwebtoken');
const { get } = require('../database');

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Требуется авторизация' });
  }

  jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Недействительный токен' });
    }

    const user = await get('SELECT * FROM users WHERE id = ? AND is_active = 1', [decoded.userId]);
    if (!user) {
      return res.status(403).json({ error: 'Пользователь не найден' });
    }

    req.user = user;
    next();
  });
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Недостаточно прав' });
    }
    next();
  };
}

module.exports = { authenticateToken, requireRole };
