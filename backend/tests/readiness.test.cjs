const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const mongoose = require('mongoose');
const app = require('../src/app').default;

test('readiness fails when MongoDB is unavailable and retries on the next probe', async t => {
  const connect = t.mock.method(mongoose, 'connect', async () => {
    throw new Error('Test database is unavailable');
  });
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;

  const health = await fetch(origin + '/health');
  assert.equal(health.status, 200);
  assert.equal((await health.json()).dbConnected, false);
  assert.equal(connect.mock.callCount(), 0);

  for (let attempt = 1; attempt <= 2; attempt++) {
    const ready = await fetch(origin + '/ready');
    assert.equal(ready.status, 503);
    assert.equal(ready.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await ready.json(), { status: 'unavailable' });
    assert.equal(connect.mock.callCount(), attempt);
  }
});
