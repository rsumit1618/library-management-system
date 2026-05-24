import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import request from 'supertest';

process.env.NODE_ENV = 'test';

test('items API supports create, list, update, and delete', async () => {
  const tempDir = await mkdtemp(path.join(tmpdir(), 'json-api-test-'));
  process.env.JSON_DB_PATH = path.join(tempDir, 'db.json');
  const { createApp } = await import('../src/app.js');

  const app = createApp();

  try {
    const created = await request(app)
      .post('/api/v1/items')
      .send({ name: 'Test item', description: 'Created by test' })
      .expect(201);

    assert.equal(created.body.data.name, 'Test item');
    assert.equal(created.body.data.status, 'active');

    const listed = await request(app).get('/api/v1/items').expect(200);
    assert.equal(listed.body.data.length, 1);

    const id = created.body.data.id;
    const updated = await request(app)
      .patch(`/api/v1/items/${id}`)
      .send({ status: 'archived' })
      .expect(200);

    assert.equal(updated.body.data.status, 'archived');

    await request(app).delete(`/api/v1/items/${id}`).expect(200);
    const afterDelete = await request(app).get('/api/v1/items').expect(200);
    assert.equal(afterDelete.body.data.length, 0);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
});

test('items API rejects invalid payloads', async () => {
  const tempDir = await mkdtemp(path.join(tmpdir(), 'json-api-test-'));
  process.env.JSON_DB_PATH = path.join(tempDir, 'db.json');
  const { createApp } = await import(`../src/app.js?case=${Date.now()}`);
  const app = createApp();

  try {
    const response = await request(app)
      .post('/api/v1/items')
      .send({ name: 'x' })
      .expect(400);

    assert.equal(response.body.error.message, 'Validation failed');
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
});
