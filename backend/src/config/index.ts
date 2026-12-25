import dotenv from 'dotenv';
import path from 'path';
import { randomBytes } from 'node:crypto';

dotenv.config();

const configuredJwtSecret = process.env.JWT_SECRET;

// Never run a production deployment with a missing JWT secret.
// For local development, use a fresh per-process secret rather than a
// reusable hard-coded signing key.
if (process.env.NODE_ENV === 'production' && !configuredJwtSecret) {
  throw new Error('JWT_SECRET must be set before starting in production.');
}

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  jwtSecret: configuredJwtSecret || randomBytes(32).toString('hex'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  dbPath: process.env.DB_PATH || path.resolve(process.cwd(), '../data/taxi.db'),
  isDev: process.env.NODE_ENV !== 'production',
  defaultServiceRadiusMeters: 4000,
  defaultCommissionPercent: 10.0,
  defaultBaseFareUzs: 5000,
  defaultPricePerKmUzs: 2000,
  defaultMinimumFareUzs: 8000,
  defaultWaitingPricePerMinUzs: 500
};
