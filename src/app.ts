import { Hono } from 'hono'

export type Deps = Record<string, never>

export function createApp(_deps: Deps = {}) {
  const app = new Hono()

  app.get('/', (c) =>
    c.html(
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Todo app</title></head>' +
        '<body><h1>Todo app</h1><p>Placeholder page.</p></body></html>',
    ),
  )

  return app
}
