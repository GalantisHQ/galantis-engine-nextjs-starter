import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { registerHooks } from 'node:module'
import { test } from 'node:test'

// Next finds `./store` and gives nothing for `server-only`. Node needs to be told both.
registerHooks({
  resolve: (name, context, next) => {
    if (name === 'server-only') return { url: 'data:text/javascript,', shortCircuit: true }
    const ours = name.startsWith('./') && !context.parentURL?.includes('/node_modules/')
    return next(ours ? `${name}.ts` : name, context)
  },
})

test('each call says the name and the version of this app', async (t) => {
  const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const calls = []
  const server = createServer((request, response) => {
    calls.push([request.url, request.headers['galantis-client']])
    const body = request.url.endsWith('/receiving') ? { data: [{ host: 'in.example.com', state: 'live' }] } : { timeline: [] }
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(body))
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  t.after(() => server.close())
  process.env.GALANTIS_API_KEY = 'gk_eu1_0199a1b2-3c4d-7e5f-8a9b-0c1d2e3f4a5b.not-a-key'
  process.env.GALANTIS_BASE_URL = `http://127.0.0.1:${server.address().port}`

  const { fetchSteps, receivingHost } = await import('../lib/galantis.ts')
  assert.equal(await receivingHost(), 'in.example.com')
  await fetchSteps('0199a1b2-3c4d-7e5f-8a9b-0c1d2e3f4a5a')

  assert.equal(calls.length, 2)
  for (const [url, client] of calls) assert.equal(client, `nextjs-starter/${version}`, url)
})
