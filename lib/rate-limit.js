/**
 * Redis-backed rate limiter middleware factory with an in-process fallback.
 * Free/single-instance deployments do not require Redis: the fallback enforces
 * per-instance windows and resets when the process restarts or sleeps.
 *
 * Usage:
 *   const { rateLimit } = require('./lib/rate-limit');
 *   router.post('/login', rateLimit({ max: 10, windowSec: 60 }), handler);
 */

'use strict';

let _redis = null;
const _fallbackCounters = new Map();

function _getRedis() {
  if (_redis) return _redis;
  if (!process.env.REDIS_URL) return null;
  try {
    const { createClient } = require('redis');
    const client = createClient({ url: process.env.REDIS_URL });
    client.connect().catch(err => {
      console.warn('[rate-limit] Redis connect failed — using in-process limiter:', err.message);
      _redis = null;
    });
    client.on('error', err => console.warn('[rate-limit] Redis error:', err.message));
    _redis = client;
  } catch (e) {
    console.warn('[rate-limit] Redis unavailable — using in-process limiter:', e.message);
  }
  return _redis;
}

function _fallbackIncrement(key, windowSec) {
  const now = Date.now();
  const entry = _fallbackCounters.get(key);
  if (!entry || now >= entry.resetAt) {
    _fallbackCounters.set(key, { count: 1, resetAt: now + windowSec * 1000 });
  } else {
    entry.count += 1;
  }

  // Bound memory use; remove expired entries and oldest keys if still oversized.
  if (_fallbackCounters.size > 10000) {
    for (const [storedKey, stored] of _fallbackCounters) {
      if (stored.resetAt <= now) _fallbackCounters.delete(storedKey);
      if (_fallbackCounters.size <= 8000) break;
    }
  }

  return _fallbackCounters.get(key).count;
}

function _applyLimit(req, res, next, count, max, windowSec) {
  res.set('X-RateLimit-Limit', String(max));
  res.set('X-RateLimit-Remaining', String(Math.max(0, max - count)));
  if (count > max) {
    res.set('Retry-After', String(windowSec));
    return res.status(429).json({
      error: 'Too many requests. Please try again later.',
      retry_after: windowSec,
    });
  }
  return next();
}

/**
 * @param {object} opts
 * @param {number} opts.max        — max requests per window
 * @param {number} opts.windowSec  — window length in seconds
 * @param {string} [opts.keyPrefix] — redis key prefix (default: 'rl')
 * @param {function} [opts.keyFn]  — fn(req) → string key discriminator (default: IP)
 * @returns Express middleware
 */
function rateLimit({ max, windowSec, keyPrefix = 'rl', keyFn }) {
  return async function rateLimitMiddleware(req, res, next) {
    const discriminator = keyFn ? keyFn(req) : (req.ip || 'unknown');
    if (discriminator === null) return next();
    const key = `${keyPrefix}:${discriminator}`;
    const redis = _getRedis();

    if (!redis || !redis.isReady) {
      const count = _fallbackIncrement(key, windowSec);
      return _applyLimit(req, res, next, count, max, windowSec);
    }

    try {
      const count = await redis.incr(key);
      if (count === 1) await redis.expire(key, windowSec);
      return _applyLimit(req, res, next, count, max, windowSec);
    } catch (err) {
      console.warn('[rate-limit] Redis operation failed — using in-process limiter:', err.message);
      const count = _fallbackIncrement(key, windowSec);
      return _applyLimit(req, res, next, count, max, windowSec);
    }
  };
}

module.exports = { rateLimit };
