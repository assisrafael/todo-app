import { DatabaseSync } from 'node:sqlite';

export type Db = DatabaseSync;
export type Filter = 'all' | 'active' | 'completed';

export interface Todo {
  id: number;
  title: string;
  completed: boolean;
  created_at: string;
}

interface TodoRow {
  id: number;
  title: string;
  completed: number;
  created_at: string;
}

export const DEFAULT_DB_PATH = 'todos.db';

export function createDb(path: string = process.env.DB_PATH ?? DEFAULT_DB_PATH): Db {
  const db = new DatabaseSync(path);
  db.exec(`CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  return db;
}

const toTodo = (row: TodoRow): Todo => ({ ...row, completed: row.completed === 1 });

export function listTodos(db: Db, filter: Filter = 'all'): Todo[] {
  const where =
    filter === 'active'
      ? 'WHERE completed = 0'
      : filter === 'completed'
        ? 'WHERE completed = 1'
        : '';
  const rows = db.prepare(`SELECT * FROM todos ${where} ORDER BY id`).all() as unknown as TodoRow[];
  return rows.map(toTodo);
}

export function getTodo(db: Db, id: number): Todo | undefined {
  const row = db.prepare('SELECT * FROM todos WHERE id = ?').get(id) as unknown as
    TodoRow | undefined;
  return row && toTodo(row);
}

export function createTodo(db: Db, title: string): Todo {
  const { lastInsertRowid } = db.prepare('INSERT INTO todos (title) VALUES (?)').run(title);
  return getTodo(db, Number(lastInsertRowid))!;
}

export function updateTodoTitle(db: Db, id: number, title: string): Todo | undefined {
  db.prepare('UPDATE todos SET title = ? WHERE id = ?').run(title, id);
  return getTodo(db, id);
}

export function setCompleted(db: Db, id: number, completed: boolean): Todo | undefined {
  db.prepare('UPDATE todos SET completed = ? WHERE id = ?').run(completed ? 1 : 0, id);
  return getTodo(db, id);
}

export function deleteTodo(db: Db, id: number): boolean {
  return Number(db.prepare('DELETE FROM todos WHERE id = ?').run(id).changes) > 0;
}

export function setAllCompleted(db: Db, completed: boolean): number {
  return Number(db.prepare('UPDATE todos SET completed = ?').run(completed ? 1 : 0).changes);
}

export function clearCompleted(db: Db): number {
  return Number(db.prepare('DELETE FROM todos WHERE completed = 1').run().changes);
}

export function countActive(db: Db): number {
  const row = db
    .prepare('SELECT COUNT(*) AS n FROM todos WHERE completed = 0')
    .get() as unknown as { n: number };
  return Number(row.n);
}

export function countCompleted(db: Db): number {
  const row = db
    .prepare('SELECT COUNT(*) AS n FROM todos WHERE completed = 1')
    .get() as unknown as { n: number };
  return Number(row.n);
}
