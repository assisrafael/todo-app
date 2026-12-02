import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createTestApp } from './helpers.js'

const app = () => createTestApp().app

test('static assets are served', async () => {
  const js = await app().request('/static/htmx.min.js')
  assert.equal(js.status, 200)
  assert.match(js.headers.get('content-type') ?? '', /javascript/)
  const css = await app().request('/static/styles.css')
  assert.equal(css.status, 200)
  assert.match(css.headers.get('content-type') ?? '', /text\/css/)
})

test('GET / renders layout', async () => {
  const res = await app().request('/')
  const html = await res.text()
  assert.match(html, /<h1>Todos<\/h1>/)
  assert.match(html, /\/static\/htmx\.min\.js/)
})
