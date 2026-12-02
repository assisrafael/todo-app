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
  assert.equal((await app().request('/static/app.js')).status, 200);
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

test('POST /todos rejects empty and over-long titles with 422', async () => {
  const a = app();
  const empty = await post(a, '   ');
  assert.equal(empty.status, 422);
  assert.equal(empty.headers.get('HX-Retarget'), '#error');
  assert.match(await empty.text(), /id="error"[^>]*>Title cannot be empty/);
  const long = await post(a, 'x'.repeat(201));
  assert.equal(long.status, 422);
  assert.match(await long.text(), /longer than 200/);
  assert.equal((await post(a, 'x'.repeat(200))).status, 201);
  assert.equal((await (await a.request('/')).text()).match(/<li /g)?.length, 1);
});

test('POST /todos/:id/toggle flips completed both ways and persists', async () => {
  const { app: a, db } = createTestApp();
  db.prepare("INSERT INTO todos (title) VALUES ('Buy milk')").run();
  let res = await a.request('/todos/1/toggle', { method: 'POST' });
  assert.equal(res.status, 200);
  let html = await res.text();
  assert.match(html, /^<li id="todo-1" class="completed"/);
  assert.match(html, /checked/);
  assert.match(await (await a.request('/')).text(), /class="completed"/);
  res = await a.request('/todos/1/toggle', { method: 'POST' });
  html = await res.text();
  assert.doesNotMatch(html, /class="completed"|checked/);
  assert.doesNotMatch(await (await a.request('/')).text(), /class="completed"/);
});

test('TodoItem has an htmx toggle checkbox', async () => {
  const { app: a, db } = createTestApp();
  db.prepare("INSERT INTO todos (title) VALUES ('x')").run();
  const html = await (await a.request('/')).text();
  assert.match(html, /hx-post="\/todos\/1\/toggle"/);
  assert.match(html, /hx-target="#todo-1"/);
  assert.match(html, /hx-swap="outerHTML"/);
});

test('POST /todos/:id/toggle returns 404 for an unknown id', async () => {
  assert.equal((await app().request('/todos/99/toggle', { method: 'POST' })).status, 404);
});

test('DELETE /todos/:id removes the todo, returns only the counter and persists', async () => {
  const { app: a, db } = createTestApp();
  db.prepare("INSERT INTO todos (title) VALUES ('Buy milk')").run();
  const res = await a.request('/todos/1', { method: 'DELETE' });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.doesNotMatch(html, /<li/);
  assert.match(html, /id="todo-count" hx-swap-oob="true"/);
  assert.match(html, /<strong>0<\/strong> items left/);
  assert.doesNotMatch(await (await a.request('/')).text(), /id="todo-1"/);
});

test('DELETE /todos/:id returns 404 for an unknown id', async () => {
  assert.equal((await app().request('/todos/99', { method: 'DELETE' })).status, 404);
});

test('TodoItem has an htmx delete button', async () => {
  const { app: a, db } = createTestApp();
  db.prepare("INSERT INTO todos (title) VALUES ('x')").run();
  const html = await (await a.request('/')).text();
  assert.match(html, /hx-delete="\/todos\/1"/);
});

test('GET /todos/:id/edit returns a prefilled edit form', async () => {
  const { app: a, db } = createTestApp();
  db.prepare("INSERT INTO todos (title) VALUES ('Buy milk')").run();
  const res = await a.request('/todos/1/edit');
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /hx-put="\/todos\/1"/);
  assert.match(html, /value="Buy milk"/);
  assert.match(html, /autofocus/);
  assert.equal((await a.request('/todos/99/edit')).status, 404);
});

test('GET /todos/:id returns the normal item (cancel)', async () => {
  const { app: a, db } = createTestApp();
  db.prepare("INSERT INTO todos (title) VALUES ('Buy milk')").run();
  const html = await (await a.request('/todos/1')).text();
  assert.match(html, /id="todo-1"/);
  assert.match(html, /Buy milk/);
  assert.equal((await a.request('/todos/99')).status, 404);
});

test('PUT /todos/:id updates the title, trims it and persists', async () => {
  const { app: a, db } = createTestApp();
  db.prepare("INSERT INTO todos (title) VALUES ('Buy milk')").run();
  const res = await a.request('/todos/1', {
    method: 'PUT',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'title=++Buy+bread+',
  });
  assert.equal(res.status, 200);
  assert.match(await res.text(), /Buy bread/);
  assert.match(await (await a.request('/')).text(), /Buy bread/);
});

test('PUT /todos/:id rejects invalid titles with 422 and 404s unknown ids', async () => {
  const { app: a, db } = createTestApp();
  db.prepare("INSERT INTO todos (title) VALUES ('Buy milk')").run();
  const put = (id: number, body: string) =>
    a.request(`/todos/${id}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
    });
  const empty = await put(1, 'title=+');
  assert.equal(empty.status, 422);
  assert.equal(empty.headers.get('HX-Retarget'), '#error-1');
  assert.match(await empty.text(), /id="error-1"/);
  assert.equal((await put(1, `title=${'x'.repeat(201)}`)).status, 422);
  assert.match(await (await a.request('/')).text(), /Buy milk/);
  assert.equal((await put(99, 'title=x')).status, 404);
});

test('TodoItem title enters edit mode on dblclick', async () => {
  const { app: a, db } = createTestApp();
  db.prepare("INSERT INTO todos (title) VALUES ('x')").run();
  const html = await (await a.request('/')).text();
  assert.match(html, /hx-get="\/todos\/1\/edit"/);
  assert.match(html, /hx-trigger="dblclick"/);
});

const seed = (db: ReturnType<typeof createTestApp>['db']) => {
  db.prepare(
    "INSERT INTO todos (title, completed) VALUES ('Open one', 0), ('Done one', 1), ('Open two', 0)",
  ).run();
};
const hx = { 'HX-Request': 'true' };

test('GET / shows counter with pluralization and marks the selected filter', async () => {
  const { app: a, db } = createTestApp();
  seed(db);
  let html = await (await a.request('/')).text();
  assert.match(html, /<strong>2<\/strong> items left/);
  assert.match(html, /<a href="\/" class="selected"/);
  assert.match(html, /hx-get="\/\?filter=active"[^>]*hx-push-url="true"/);
  assert.match(html, /hx-target="#todo-list"/);
  db.prepare('DELETE FROM todos WHERE id = 3').run();
  html = await (await a.request('/')).text();
  assert.match(html, /<strong>1<\/strong> item left/);
});

test('GET /?filter=active deep link renders only active todos, selected', async () => {
  const { app: a, db } = createTestApp();
  seed(db);
  const html = await (await a.request('/?filter=active')).text();
  assert.match(html, /<html/);
  assert.match(html, /Open one/);
  assert.doesNotMatch(html, /Done one/);
  assert.match(html, /class="selected"[^>]*hx-get="\/\?filter=active"/);
});

test('GET /?filter=completed deep link renders only completed todos', async () => {
  const { app: a, db } = createTestApp();
  seed(db);
  const html = await (await a.request('/?filter=completed')).text();
  assert.match(html, /Done one/);
  assert.doesNotMatch(html, /Open one/);
});

test('unknown filter falls back to all', async () => {
  const { app: a, db } = createTestApp();
  seed(db);
  const html = await (await a.request('/?filter=bogus')).text();
  assert.match(html, /Open one/);
  assert.match(html, /Done one/);
});

test('htmx filter request returns list fragment plus oob filters and counter', async () => {
  const { app: a, db } = createTestApp();
  seed(db);
  const html = await (await a.request('/?filter=completed', { headers: hx })).text();
  assert.doesNotMatch(html, /<html/);
  assert.match(html, /^<ul id="todo-list">/);
  assert.match(html, /Done one/);
  assert.doesNotMatch(html, /Open one/);
  assert.match(html, /id="filters" hx-swap-oob="true"/);
  assert.match(html, /class="selected"[^>]*hx-get="\/\?filter=completed"/);
  assert.match(html, /id="todo-count" hx-swap-oob="true"/);
});

test('history restore request gets the full page', async () => {
  const { app: a } = createTestApp();
  const html = await (
    await a.request('/?filter=active', { headers: { ...hx, 'HX-History-Restore-Request': 'true' } })
  ).text();
  assert.match(html, /<html/);
});

test('add and toggle responses carry an oob counter', async () => {
  const { app: a, db } = createTestApp();
  seed(db);
  let html = await (await post(a, 'New')).text();
  assert.match(html, /^<li id="todo-4"/);
  assert.match(html, /id="todo-count" hx-swap-oob="true"[^>]*><strong>3<\/strong> items left/);
  html = await (await a.request('/todos/1/toggle', { method: 'POST' })).text();
  assert.match(html, /<strong>2<\/strong> items left/);
  assert.match(html, /hx-swap-oob="true"/);
});

test('toggle-all completes everything when any is active, then reactivates', async () => {
  const { app: a, db } = createTestApp();
  seed(db);
  let html = await (await a.request('/todos/toggle-all', { method: 'POST', headers: hx })).text();
  assert.match(html, /^<ul id="todo-list">/);
  assert.equal((html.match(/<li /g) ?? []).length, 3);
  assert.match(html, /<strong>0<\/strong> items left/);
  assert.match(html, /id="clear-completed"(?![^>]*hidden)/);
  html = await (await a.request('/todos/toggle-all', { method: 'POST', headers: hx })).text();
  assert.match(html, /<strong>3<\/strong> items left/);
  assert.match(html, /id="clear-completed" hidden/);
});

test('toggle-all respects the current filter from HX-Current-URL', async () => {
  const { app: a, db } = createTestApp();
  seed(db);
  const html = await (
    await a.request('/todos/toggle-all', {
      method: 'POST',
      headers: { ...hx, 'HX-Current-URL': 'http://localhost/?filter=active' },
    })
  ).text();
  assert.doesNotMatch(html, /<li /); // all now completed, active filter shows none
  assert.match(html, /<strong>0<\/strong> items left/);
});

test('DELETE /todos/completed removes completed and returns list, counter, button', async () => {
  const { app: a, db } = createTestApp();
  seed(db);
  const html = await (
    await a.request('/todos/completed', { method: 'DELETE', headers: hx })
  ).text();
  assert.match(html, /Open one/);
  assert.match(html, /Open two/);
  assert.doesNotMatch(html, /Done one/);
  assert.match(html, /<strong>2<\/strong> items left/);
  assert.match(html, /id="clear-completed" hidden/);
});

test('clear-completed button is hidden on load without completed todos, shown with them', async () => {
  const { app: a, db } = createTestApp();
  assert.match(await (await a.request('/')).text(), /id="clear-completed" hidden/);
  seed(db);
  const html = await (await a.request('/')).text();
  assert.match(html, /id="toggle-all"/);
  assert.match(html, /id="clear-completed"(?![^>]*hidden)/);
});

test('toggling a todo updates the clear-completed button out-of-band', async () => {
  const { app: a, db } = createTestApp();
  seed(db);
  await a.request('/todos/2/toggle', { method: 'POST' });
  const html = await (await a.request('/todos/1/toggle', { method: 'POST' })).text();
  assert.match(html, /id="clear-completed"[^>]*hx-swap-oob="true"/);
});
