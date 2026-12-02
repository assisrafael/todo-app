import { Hono } from 'hono'
import { serveStatic } from '@hono/node-server/serve-static'
import { createDb, type Db } from './db.js'
import { Layout } from './views/Layout.js'

export interface Deps {
  db: Db
}

export function createApp(deps: Partial<Deps> = {}) {
  const _db = deps.db ?? createDb()
  const app = new Hono()

  app.use('/static/*', serveStatic({ root: './public', rewriteRequestPath: (p) => p.replace(/^\/static/, '') }))

  app.get('/', (c) =>
    c.html(
      <Layout>
        <h1>Todos</h1>
      </Layout>,
    ),
  )

  return app
}
