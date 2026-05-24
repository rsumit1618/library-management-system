import assert from 'node:assert/strict';
import { copyFile, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import request from 'supertest';

process.env.NODE_ENV = 'test';

test('library API supports queries, loans, and reset from master JSON', async () => {
  const tempDir = await mkdtemp(path.join(tmpdir(), 'library-api-test-'));
  const masterPath = path.resolve('data/library-master.json');
  const testMasterPath = path.join(tempDir, 'library-master.json');
  const testWorkingPath = path.join(tempDir, 'library-working.json');

  process.env.MASTER_JSON_DB_PATH = testMasterPath;
  process.env.JSON_DB_PATH = testWorkingPath;

  await copyFile(masterPath, testMasterPath);
  await copyFile(masterPath, testWorkingPath);

  const { createApp } = await import('../src/app.js');
  const app = createApp();

  try {
    const queryResponse = await request(app)
      .get('/api/v1/library/books?search=clean&status=available')
      .expect(200);

    assert.equal(queryResponse.body.meta.count, 1);
    assert.equal(queryResponse.body.data[0].id, 'book-1001');

    await request(app)
      .post('/api/v1/library/loans')
      .send({ bookId: 'book-1001', memberId: 'mem-2001', dueDate: '2026-07-01' })
      .expect(201);

    const changedWorking = await readFile(testWorkingPath, 'utf8');
    const master = await readFile(testMasterPath, 'utf8');
    assert.notEqual(changedWorking, master);

    await request(app).post('/api/v1/library/reset').expect(200);

    const resetWorking = await readFile(testWorkingPath, 'utf8');
    assert.equal(JSON.parse(resetWorking).books.length, 20);
    assert.deepEqual(JSON.parse(resetWorking), JSON.parse(master));
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
});
