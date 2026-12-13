'use strict';
const { token } = require('./helpers');
const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Layer = require('../src/models/Layer');
const Feature = require('../src/models/Feature');

test('GET /api/health works without a database', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('unknown API route returns JSON 404', async () => {
  const res = await request(app).get('/api/nope');
  assert.equal(res.status, 404);
  assert.ok(res.body.error.message);
});

test('write endpoints require authentication', async () => {
  for (const [method, url] of [
    ['post', '/api/layers'],
    ['patch', '/api/layers/507f1f77bcf86cd799439011'],
    ['delete', '/api/layers/507f1f77bcf86cd799439011'],
    ['post', '/api/layers/507f1f77bcf86cd799439011/features'],
    ['put', '/api/features/507f1f77bcf86cd799439011'],
    ['delete', '/api/features/507f1f77bcf86cd799439011'],
  ]) {
    const res = await request(app)[method](url).send({});
    assert.equal(res.status, 401, `${method} ${url}`);
  }
});

test('invalid ids are rejected with 400', async () => {
  const res = await request(app).get('/api/layers/not-an-id');
  assert.equal(res.status, 400);
});

test('editors cannot delete layers', async () => {
  const res = await request(app).delete('/api/layers/507f1f77bcf86cd799439011').set('Authorization', `Bearer ${token('editor')}`);
  assert.equal(res.status, 403);
});

test('login validates input and rejects bad credentials', async (t) => {
  let res = await request(app).post('/api/auth/login').send({ email: 'nope' });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.message, 'Validation failed');

  t.mock.method(User, 'findOne', () => ({ select: async () => null }));
  res = await request(app).post('/api/auth/login').send({ email: 'a@b.co', password: 'x' });
  assert.equal(res.status, 401);
});

test('login returns a JWT for valid credentials', async (t) => {
  const user = { verifyPassword: async () => true, _id: 'abc', role: 'admin', email: 'a@b.co', toJSON: () => ({ id: 'abc', email: 'a@b.co', role: 'admin' }) };
  t.mock.method(User, 'findOne', () => ({ select: async () => user }));
  const res = await request(app).post('/api/auth/login').send({ email: 'A@b.co', password: 'secret' });
  assert.equal(res.status, 200);
  assert.ok(res.body.token.split('.').length === 3);
});

test('POST /api/layers validates the body and creates a layer', async (t) => {
  const auth = { Authorization: `Bearer ${token()}` };
  let res = await request(app).post('/api/layers').set(auth).send({ name: '' });
  assert.equal(res.status, 400);

  t.mock.method(Layer, 'findOne', () => ({ sort: () => ({ select: async () => ({ order: 2 }) }) }));
  let created;
  t.mock.method(Layer, 'create', async (doc) => {
    created = doc;
    return { toJSON: () => ({ id: 'x', ...doc }) };
  });
  res = await request(app).post('/api/layers').set(auth).send({ name: ' Roads ', geometryType: 'LineString' });
  assert.equal(res.status, 201);
  assert.equal(created.name, 'Roads');
  assert.equal(created.order, 3);
});

test('POST /api/layers/:id/features inserts valid features, skips invalid ones and updates metadata', async (t) => {
  const layer = {
    _id: '507f1f77bcf86cd799439011',
    featureCount: 0,
    columns: [],
    geometryType: 'Point',
    bbox: undefined,
    saved: false,
    async save() { this.saved = true; },
    toJSON() { return { id: 'l', featureCount: this.featureCount, bbox: this.bbox, columns: this.columns, geometryType: this.geometryType }; },
  };
  t.mock.method(Layer, 'findById', async () => layer);
  t.mock.method(Feature, 'insertMany', async (docs) => docs.map((d, i) => ({ toGeoJSON: () => ({ type: 'Feature', id: `f${i}`, geometry: d.geometry, properties: d.properties }) })));

  const res = await request(app)
    .post('/api/layers/507f1f77bcf86cd799439011/features')
    .set('Authorization', `Bearer ${token()}`)
    .send({
      features: [
        { type: 'Feature', geometry: { type: 'Point', coordinates: [91.78, 22.47] }, properties: { Name: 'A', 'bad.key': 5, n: 2 } },
        { type: 'Feature', geometry: { type: 'Point', coordinates: [500000, 2000000] }, properties: {} },
      ],
    });
  assert.equal(res.status, 201);
  assert.equal(res.body.inserted, 1);
  assert.equal(res.body.skipped, 1);
  assert.equal(layer.featureCount, 1);
  assert.deepEqual(layer.bbox, [91.78, 22.47, 91.78, 22.47]);
  assert.deepEqual(layer.columns.map((c) => c.name).sort(), ['Name', 'bad_key', 'n']);
  assert.ok(layer.saved);
});

test('feature list paginates with a cursor', async (t) => {
  const mk = (i) => ({ _id: `5f0000000000000000000${100 + i}`, toGeoJSON() { return { type: 'Feature', id: this._id, geometry: null, properties: {} }; } });
  t.mock.method(Feature, 'find', () => ({ sort: () => ({ limit: async (n) => Array.from({ length: Math.min(n, 3) }, (_, i) => mk(i)) }) }));
  const res = await request(app).get('/api/layers/507f1f77bcf86cd799439011/features?limit=2');
  assert.equal(res.status, 200);
  assert.equal(res.body.features.length, 2);
  assert.ok(res.body.next);
});
