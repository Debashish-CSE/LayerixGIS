'use strict';

const isProd = process.env.NODE_ENV === 'production';

const env = {
  isProd,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // Comma separated list of extra origins allowed by CORS (the Vercel deployment is same-origin,
  // so this is only needed when the API is consumed from a different domain).
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:4173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
};

function assertEnv() {
  const problems = [];
  if (!env.jwtSecret || env.jwtSecret.length < 16) {
    if (isProd) problems.push('JWT_SECRET must be set to a random string of at least 16 characters');
    else env.jwtSecret = env.jwtSecret || 'dev-only-insecure-secret-change-me';
  }
  if (problems.length) throw new Error(`Invalid environment: ${problems.join('; ')}`);
}

module.exports = { env, assertEnv };
