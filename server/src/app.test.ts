import assert from 'node:assert/strict'
import { once } from 'node:events'
import { after, test } from 'node:test'
import jwt from 'jsonwebtoken'

const testSecret = 'quizora-test-secret-for-session-tests'
process.env.JWT_SECRET = testSecret
const { default: app } = await import('./app.js')

const server = app.listen(0)
await once(server, 'listening')
const address = server.address()
if (!address || typeof address === 'string') throw new Error('Test server did not start.')
const baseUrl = `http://127.0.0.1:${address.port}`

after(async () => {
  server.close()
  await once(server, 'close')
})

test('protected routes reject requests without a session', async () => {
  const response = await fetch(`${baseUrl}/api/auth/me`)
  assert.equal(response.status, 401)
  assert.deepEqual(await response.json(), { error: 'Please sign in to continue.' })
})

test('protected routes reject malformed session tokens as unauthorized', async () => {
  const response = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: 'quizora_session=not-a-valid-token' },
  })
  assert.equal(response.status, 401)
  assert.deepEqual(await response.json(), { error: 'Your session has expired. Please sign in again.' })
})

test('protected routes reject expired session tokens as unauthorized', async () => {
  const token = jwt.sign({ sub: 'user-id' }, testSecret, { expiresIn: -1 })
  const response = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: `quizora_session=${token}` },
  })
  assert.equal(response.status, 401)
  assert.deepEqual(await response.json(), { error: 'Your session has expired. Please sign in again.' })
})

test('registration validates input before accessing the database', async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'ab', email: 'not-an-email', password: 'short' }),
  })
  assert.equal(response.status, 400)
  assert.equal(typeof (await response.json()).error, 'string')
})
