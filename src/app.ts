import { Hono } from 'hono'
import { createDb, type Db } from './db.js'

export interface Deps {
  db: Db
}

export function createApp(deps: Partial<Deps> = {}) {
  const _db = deps.db ?? createDb()
  const app = new Hono()

  app.get('/', (c) =>
    c.html(
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Todo app</title></head>' +
        '<body><h1>Todo app</h1><p>Placeholder page.</p></body></html>',
    ),
  )

  return app
}
