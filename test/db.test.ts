import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  clearCompleted,
  countActive,
  createDb,
  createTodo,
  deleteTodo,
  getTodo,
  listTodos,
  setAllCompleted,
  setCompleted,
  updateTodoTitle,
} from '../src/db.js';
import { createTestDb } from './helpers.js';

test('createDb is idempotent on the schema', () => {
  const db = createDb(':memory:');
  assert.deepEqual(listTodos(db), []);
});

test('createTodo returns the stored todo', () => {
  const db = createTestDb();
  const t = createTodo(db, 'milk');
  assert.equal(t.title, 'milk');
  assert.equal(t.completed, false);
  assert.equal(typeof t.id, 'number');
  assert.ok(t.created_at);
  assert.deepEqual(getTodo(db, t.id), t);
});

test('getTodo returns undefined for unknown id', () => {
  assert.equal(getTodo(createTestDb(), 42), undefined);
});

test('listTodos orders by id and applies filters', () => {
  const db = createTestDb();
  const a = createTodo(db, 'a');
  const b = createTodo(db, 'b');
  const c = createTodo(db, 'c');
  setCompleted(db, b.id, true);
  assert.deepEqual(
    listTodos(db).map((t) => t.id),
    [a.id, b.id, c.id],
  );
  assert.deepEqual(
    listTodos(db, 'all').map((t) => t.id),
    [a.id, b.id, c.id],
  );
  assert.deepEqual(
    listTodos(db, 'active').map((t) => t.id),
    [a.id, c.id],
  );
  assert.deepEqual(
    listTodos(db, 'completed').map((t) => t.id),
    [b.id],
  );
});

test('updateTodoTitle changes the title', () => {
  const db = createTestDb();
  const t = createTodo(db, 'old');
  assert.equal(updateTodoTitle(db, t.id, 'new')?.title, 'new');
  assert.equal(getTodo(db, t.id)?.title, 'new');
  assert.equal(updateTodoTitle(db, 999, 'x'), undefined);
});

test('setCompleted toggles both ways', () => {
  const db = createTestDb();
  const t = createTodo(db, 'x');
  assert.equal(setCompleted(db, t.id, true)?.completed, true);
  assert.equal(setCompleted(db, t.id, false)?.completed, false);
  assert.equal(setCompleted(db, 999, true), undefined);
});

test('deleteTodo reports whether a row was removed', () => {
  const db = createTestDb();
  const t = createTodo(db, 'x');
  assert.equal(deleteTodo(db, t.id), true);
  assert.equal(deleteTodo(db, t.id), false);
  assert.equal(getTodo(db, t.id), undefined);
});

test('setAllCompleted updates every row and returns the count', () => {
  const db = createTestDb();
  createTodo(db, 'a');
  createTodo(db, 'b');
  assert.equal(setAllCompleted(db, true), 2);
  assert.equal(listTodos(db, 'completed').length, 2);
  assert.equal(setAllCompleted(db, false), 2);
  assert.equal(listTodos(db, 'active').length, 2);
  assert.equal(setAllCompleted(createTestDb(), true), 0);
});

test('clearCompleted removes only completed todos', () => {
  const db = createTestDb();
  const a = createTodo(db, 'a');
  const b = createTodo(db, 'b');
  setCompleted(db, a.id, true);
  assert.equal(clearCompleted(db), 1);
  assert.deepEqual(
    listTodos(db).map((t) => t.id),
    [b.id],
  );
  assert.equal(clearCompleted(db), 0);
});

test('countActive counts uncompleted todos', () => {
  const db = createTestDb();
  assert.equal(countActive(db), 0);
  const a = createTodo(db, 'a');
  createTodo(db, 'b');
  assert.equal(countActive(db), 2);
  setCompleted(db, a.id, true);
  assert.equal(countActive(db), 1);
});

test('updateTodoTitle changes the title', () => {
  const db = createTestDb();
  const a = createTodo(db, 'a');
  assert.equal(updateTodoTitle(db, a.id, 'b')?.title, 'b');
  assert.equal(updateTodoTitle(db, 999, 'x'), undefined);
});
