import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import { prisma } from '../config/db.js';

// Detect if RSA keys are loaded (PEM format)
const isRsaAvailable = typeof config.jwtPrivateKey === 'string' && config.jwtPrivateKey.startsWith('-----BEGIN');

const accessOptions = isRsaAvailable
  ? { algorithm: 'RS256', expiresIn: config.jwtAccessExpiresIn }
  : { algorithm: 'HS256', expiresIn: config.jwtAccessExpiresIn };

const refreshOptions = isRsaAvailable
  ? { algorithm: 'RS256', expiresIn: config.jwtRefreshExpiresIn }
  : { algorithm: 'HS256', expiresIn: config.jwtRefreshExpiresIn };

const verifyOptions = { algorithms: ['RS256', 'HS256'] };

export function signAccessToken(payload) {
  return jwt.sign(payload, config.jwtPrivateKey, accessOptions);
}

export function signRefreshToken(payload) {
  return jwt.sign(payload, config.jwtPrivateKey, refreshOptions);
}

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.jwtPublicKey, verifyOptions);
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }
    // Check token version — reject tokens issued before a password change
    if (decoded.tv !== undefined && decoded.tv < user.tokenVersion) {
      return res.status(401).json({ message: 'Session expired. Please log in again.', expired: true });
    }
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired', expired: true });
    }
    return res.status(401).json({ message: 'Invalid token' });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role.toLowerCase())) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }
    next();
  };
};
