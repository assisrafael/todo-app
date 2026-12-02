import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTestApp } from './helpers.js';

const form = { 'content-type': 'application/x-www-form-urlencoded' };

test('GET / on an empty db shows the empty list, zero counter and hidden bulk actions', async () => {
  const { app } = createTestApp();
  const res = await app.request('/');
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<ul id="todo-list"><\/ul>/);
  assert.match(html, /<strong>0<\/strong> items left/);
  assert.match(html, /id="clear-completed" hidden/);
});

test('unknown and non-numeric ids return 404 on every id route', async () => {
  const { app } = createTestApp();
  const calls: [string, string][] = [
    ['GET', '/todos/abc'],
    ['GET', '/todos/abc/edit'],
    ['POST', '/todos/abc/toggle'],
    ['PUT', '/todos/abc'],
    ['DELETE', '/todos/abc'],
    ['GET', '/todos/0'],
    ['DELETE', '/todos/0'],
  ];
  for (const [method, path] of calls) {
    const res = await app.request(path, {
      method,
      headers: form,
      body: method === 'PUT' ? 'title=x' : undefined,
    });
    assert.equal(res.status, 404, `${method} ${path}`);
  }
  assert.equal((await app.request('/nope')).status, 404);
});

test('POST /todos without a title field is a 422 targeting #error', async () => {
  const { app } = createTestApp();
  const res = await app.request('/todos', { method: 'POST', headers: form, body: '' });
  assert.equal(res.status, 422);
  assert.equal(res.headers.get('HX-Retarget'), '#error');
  assert.match(await res.text(), /id="error"/);
});

test('PUT /todos/:id without a title field is a 422 and leaves the todo unchanged', async () => {
  const { app, db } = createTestApp();
  db.prepare("INSERT INTO todos (title) VALUES ('Keep me')").run();
  const res = await app.request('/todos/1', { method: 'PUT', headers: form, body: '' });
  assert.equal(res.status, 422);
  assert.match(await (await app.request('/todos/1')).text(), /Keep me/);
});

test('bulk actions on an empty db succeed and return an empty list', async () => {
  const { app } = createTestApp();
  const calls: [string, string][] = [
    ['POST', '/todos/toggle-all'],
    ['DELETE', '/todos/completed'],
  ];
  for (const [method, path] of calls) {
    const res = await app.request(path, { method });
    assert.equal(res.status, 200, `${method} ${path}`);
    const html = await res.text();
    assert.match(html, /^<ul id="todo-list"><\/ul>/);
    assert.match(html, /<strong>0<\/strong> items left/);
  }
});

test('edit, cancel and save round trip keeps the same item id', async () => {
  const { app, db } = createTestApp();
  db.prepare("INSERT INTO todos (title) VALUES ('Old')").run();
  assert.match(await (await app.request('/todos/1/edit')).text(), /value="Old"/);
  assert.match(await (await app.request('/todos/1')).text(), /id="todo-1"[\s\S]*Old/);
  const saved = await app.request('/todos/1', { method: 'PUT', headers: form, body: 'title=New' });
  assert.equal(saved.status, 200);
  const html = await saved.text();
  assert.match(html, /^<li id="todo-1"/);
  assert.match(html, /New/);
  assert.doesNotMatch(html, /Old/);
});
