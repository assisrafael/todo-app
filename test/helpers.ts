import { createApp } from '../src/app.js';
import { createDb, type Db } from '../src/db.js';

/** Fresh in-memory database with the schema applied. Never touches todos.db. */
export const createTestDb = (): Db => createDb(':memory:');

/** App wired to a fresh in-memory database. */
export function createTestApp(db: Db = createTestDb()) {
  return { app: createApp({ db }), db };
}
