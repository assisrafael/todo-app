import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTestApp } from './helpers.js';

const app = () => createTestApp().app;

test('static assets are served', async () => {
  const js = await app().request('/static/htmx.min.js');
  assert.equal(js.status, 200);
  assert.match(js.headers.get('content-type') ?? '', /javascript/);
  const css = await app().request('/static/styles.css');
  assert.equal(css.status, 200);
  assert.match(css.headers.get('content-type') ?? '', /text\/css/);
});

test('GET / renders layout', async () => {
  const res = await app().request('/');
  const html = await res.text();
  assert.match(html, /<h1>Todos<\/h1>/);
  assert.match(html, /\/static\/htmx\.min\.js/);
});

const post = (a: ReturnType<typeof app>, title: string) =>
  a.request('/todos', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ title }),
  });

test('GET / renders the add form and existing todos', async () => {
  const { app: a, db } = createTestApp();
  db.prepare("INSERT INTO todos (title) VALUES ('Buy milk')").run();
  const html = await (await a.request('/')).text();
  assert.match(html, /hx-post="\/todos"/);
  assert.match(html, /hx-target="#todo-list"/);
  assert.match(html, /hx-swap="beforeend"/);
  assert.match(html, /<ul id="todo-list">/);
  assert.match(html, /<li id="todo-1"[^>]*>.*Buy milk/);
});

test('POST /todos returns only the new item fragment and persists it', async () => {
  const a = app();
  const res = await post(a, '  Walk dog ');
  assert.ok(res.status === 200 || res.status === 201);
  const html = await res.text();
  assert.match(html, /^<li id="todo-1"/);
  assert.match(html, /Walk dog/);
  assert.doesNotMatch(html, /<html/);
  assert.match(await (await a.request('/')).text(), /id="todo-1"/);
});

test('POST /todos rejects an empty title with 400', async () => {
  const a = app();
  assert.equal((await post(a, '   ')).status, 400);
  assert.doesNotMatch(await (await a.request('/')).text(), /<li /);
});
