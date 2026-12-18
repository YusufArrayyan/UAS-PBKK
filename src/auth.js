const { createHash, randomBytes } = require('node:crypto');
const { matches, hash } = require('./password');
const { check } = require('./rules');

const digest = token => createHash('sha256').update(token).digest('hex');
const cookie = { httpOnly: true, sameSite: 'strict', path: '/' };
const ttl = 8 * 3600000;

const dummy = hash(randomBytes(24));
const failures = new Map();
function auth(app, db) {
  app.post('/api/login', (req, res) => {
    const { email, password } = req.body || {};
    check(typeof email === 'string' && email.trim() && typeof password === 'string' &&
      password.length > 0 && password.length <= 128, 422, 'Isi email dan kata sandi.');
    const now = Date.now();
    const attempts = (failures.get(req.ip) || []).filter(t => t > now - 60000);
    check(attempts.length < 10, 429, 'Terlalu banyak percobaan. Coba lagi dalam satu menit.');
    const user = db.prepare('SELECT * FROM users WHERE email=?').get(email.trim());
    if (!matches(password, user?.password_hash || dummy) || !user) {
      failures.set(req.ip, [...attempts, now]);
      return res.status(401).json({ error: 'Email atau kata sandi salah.' });
    }
    failures.delete(req.ip);
    const token = randomBytes(32).toString('hex');
    db.prepare('DELETE FROM sessions WHERE expires_at<=? OR digest=?').run(now, req.sessionKey);
    db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(digest(token), user.id, now + ttl);
    res.cookie('sid', token, { ...cookie, secure: req.secure, maxAge: ttl });
    delete user.password_hash;
    res.json(user);
  });

  app.use(['/api','/admin'], (req, res, next) => {
    req.user = db.prepare(`SELECT u.id,u.name,u.email,u.role FROM sessions s
      JOIN users u ON u.id=s.user_id WHERE digest=? AND expires_at>?`).get(req.sessionKey, Date.now());
    check(req.user, 401, 'Silakan masuk terlebih dahulu.');
    next();
  });
  app.use(['/api/admin','/admin'], admin);
  app.get('/api/me', (req,res) => res.json(req.user));
  app.post('/api/logout', (req,res) => {
    db.prepare('DELETE FROM sessions WHERE digest=?').run(req.sessionKey);
    res.clearCookie('sid', cookie).sendStatus(204);
  });
}

function sessionKey(req,res,next) {
  req.sessionKey = digest(req.headers.cookie?.match(/(?:^|;\s*)sid=([a-f0-9]{64})(?:;|$)/)?.[1] || '');
  next();
}

function admin(req,res,next) {
  check(req.user.role === 'admin', 403, 'Khusus pengurus UKM.');
  next();
}

module.exports = { auth, sessionKey, admin };
