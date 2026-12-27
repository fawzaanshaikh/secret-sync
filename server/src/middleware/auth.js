import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { config } from '../config/env.js';
import { userRepository } from '../repositories/userRepository.js';

export function signToken(user) {
  return jwt.sign({ sub: user.id, username: user.username, role: user.role }, config.jwtSecret, {
    expiresIn: '12h',
  });
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }
  try {
    const payload = jwt.verify(header.slice('Bearer '.length), config.jwtSecret);
    req.user = { id: payload.sub, username: payload.username, role: payload.role };
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin role required' });
  }
  next();
}

// Step-up check for impactful actions (project create/delete, member add/remove,
// branch settings, admin review decisions): the acting user must re-enter their
// own account password alongside the action, verified against the stored bcrypt
// hash. No separate shared secret, so it stays meaningful in the audit trail.
export function requirePasswordConfirmation(req, res, next) {
  const { password } = req.body ?? {};
  if (typeof password !== 'string' || !password) {
    return res.status(400).json({ error: 'Password confirmation is required for this action' });
  }
  const hash = userRepository.findPasswordHash(req.user.id);
  if (!hash || !bcrypt.compareSync(password, hash)) {
    return res.status(401).json({ error: 'Incorrect password' });
  }
  next();
}

// Same check, but only for admins. Used on routes any eligible reviewer can hit
// (project members too), where the gate should apply only to the admin case.
export function requirePasswordConfirmationIfAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return next();
  return requirePasswordConfirmation(req, res, next);
}
