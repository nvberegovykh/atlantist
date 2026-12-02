'use strict';

const express = require('express');
const request = require('supertest');

describe('rateLimit without Redis', () => {
  let app;
  let prefix;

  beforeEach(() => {
    delete process.env.REDIS_URL;
    jest.resetModules();
    const { rateLimit } = require('../../lib/rate-limit');
    prefix = 'test-memory-' + Date.now() + '-' + Math.random();
    app = express();
    app.get('/limited', rateLimit({
      max: 2,
      windowSec: 60,
      keyPrefix: prefix,
      keyFn: () => 'same-client'
    }), (_req, res) => res.json({ ok: true }));
  });

  test('enforces the configured limit in the in-process fallback', async () => {
    expect((await request(app).get('/limited')).status).toBe(200);
    expect((await request(app).get('/limited')).status).toBe(200);
    const blocked = await request(app).get('/limited');
    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBe('60');
  });
});
