import assert from 'node:assert/strict'
import { once } from 'node:events'
import { after, test } from 'node:test'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { User } from './models.js'

const testSecret = 'quizora-test-secret-for-session-tests'
process.env.JWT_SECRET = testSecret
const originalNodeEnv = process.env.NODE_ENV
process.env.NODE_ENV = 'production'
const { default: app } = await import('./app.js')
if (originalNodeEnv === undefined) delete process.env.NODE_ENV
else process.env.NODE_ENV = originalNodeEnv

const server = app.listen(0)
await once(server, 'listening')
const address = server.address()
if (!address || typeof address === 'string') throw new Error('Test server did not start.')
const baseUrl = `http://127.0.0.1:${address.port}`
const testUser = {
  id: '507f1f77bcf86cd799439011',
  username: 'quiz-user',
  email: 'quiz-user@example.test',
  role: 'user',
  passwordHash: 'hashed-password',
}
const testProfile = {
  id: testUser.id,
  username: testUser.username,
  email: testUser.email,
  role: testUser.role,
  createdAt: '2025-01-01T00:00:00.000Z',
}
const findOneQuery = (value: unknown): ReturnType<typeof User.findOne> =>
  ({ select: async () => value }) as unknown as ReturnType<typeof User.findOne>
const findByIdQuery = (value: unknown): ReturnType<typeof User.findById> =>
  ({ select: async () => value }) as unknown as ReturnType<typeof User.findById>
const existsQuery = (value: unknown): ReturnType<typeof User.exists> =>
  Promise.resolve(value) as unknown as ReturnType<typeof User.exists>

after(async () => {
  server.close()
  await once(server, 'close')
})

test('protected routes reject requests without a session', async () => {
  const response = await fetch(`${baseUrl}/api/auth/me`)
  assert.equal(response.status, 401)
  assert.deepEqual(await response.json(), { error: 'Please sign in to continue.' })
})

test('the production client origin is allowed to make credentialed auth requests', async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://quizora-client.vercel.app',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type',
    },
  })

  assert.equal(response.status, 204)
  assert.equal(response.headers.get('access-control-allow-origin'), 'https://quizora-client.vercel.app')
  assert.equal(response.headers.get('access-control-allow-credentials'), 'true')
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

test('registration creates a user and returns a secure cross-origin session cookie', async (t) => {
  t.mock.method(User, 'exists', () => existsQuery(null))
  t.mock.method(User, 'create', async () => new User({
    _id: testUser.id,
    username: testUser.username,
    email: testUser.email,
    passwordHash: testUser.passwordHash,
    role: testUser.role,
  }))
  const hashPassword = t.mock.method(bcrypt, 'hash', async () => 'hashed-password')

  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: testUser.username,
      email: testUser.email,
      password: 'a-valid-test-password',
    }),
  })

  assert.equal(response.status, 201)
  assert.deepEqual((await response.json()).user, {
    id: testUser.id,
    username: testUser.username,
    email: testUser.email,
    role: testUser.role,
  })
  assert.equal(hashPassword.mock.callCount(), 1)
  const cookie = response.headers.get('set-cookie') ?? ''
  assert.match(cookie, /quizora_session=/)
  assert.match(cookie, /HttpOnly/i)
  assert.match(cookie, /Secure/i)
  assert.match(cookie, /SameSite=None/i)
})

test('registration rejects an already registered username or email', async (t) => {
  t.mock.method(User, 'exists', () => existsQuery({ _id: testUser.id }))

  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: testUser.username,
      email: testUser.email,
      password: 'a-valid-test-password',
    }),
  })

  assert.equal(response.status, 409)
  assert.deepEqual(await response.json(), {
    error: 'That username or email is already registered.',
  })
})

test('login accepts an identity and password and returns a secure session cookie', async (t) => {
  t.mock.method(User, 'findOne', () => findOneQuery(testUser))
  t.mock.method(bcrypt, 'compare', async () => true)

  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identity: testUser.email,
      password: 'a-valid-test-password',
    }),
  })

  assert.equal(response.status, 200)
  assert.deepEqual((await response.json()).user, {
    id: testUser.id,
    username: testUser.username,
    email: testUser.email,
    role: testUser.role,
  })
  const cookie = response.headers.get('set-cookie') ?? ''
  assert.match(cookie, /quizora_session=/)
  assert.match(cookie, /HttpOnly/i)
  assert.match(cookie, /Secure/i)
  assert.match(cookie, /SameSite=None/i)
})

test('login rejects incorrect passwords without issuing a session cookie', async (t) => {
  t.mock.method(User, 'findOne', () => findOneQuery(testUser))
  t.mock.method(bcrypt, 'compare', async () => false)

  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identity: testUser.username,
      password: 'incorrect-test-password',
    }),
  })

  assert.equal(response.status, 401)
  assert.deepEqual(await response.json(), {
    error: 'Email, username, or password is incorrect.',
  })
  assert.equal(response.headers.get('set-cookie'), null)
})

test('login rejects an identity that does not exist', async (t) => {
  t.mock.method(User, 'findOne', () => findOneQuery(null))
  const comparePassword = t.mock.method(bcrypt, 'compare', async () => true)

  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identity: 'missing-user@example.test',
      password: 'a-valid-test-password',
    }),
  })

  assert.equal(response.status, 401)
  assert.deepEqual(await response.json(), {
    error: 'Email, username, or password is incorrect.',
  })
  assert.equal(comparePassword.mock.callCount(), 0)
})

test('the current-user endpoint returns the authenticated user', async (t) => {
  t.mock.method(User, 'findById', () => findByIdQuery(testProfile))
  const token = jwt.sign({ sub: testUser.id }, testSecret, { expiresIn: '7d' })

  const response = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: `quizora_session=${token}` },
  })

  assert.equal(response.status, 200)
  assert.deepEqual((await response.json()).user, testProfile)
})

test('a valid session for a deleted user is rejected', async (t) => {
  t.mock.method(User, 'findById', () => findByIdQuery(null))
  const token = jwt.sign({ sub: testUser.id }, testSecret, { expiresIn: '7d' })

  const response = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: `quizora_session=${token}` },
  })

  assert.equal(response.status, 401)
  assert.deepEqual(await response.json(), {
    error: 'Your session has expired. Please sign in again.',
  })
})

test('logout clears the session cookie', async () => {
  const response = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST' })

  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ok: true })
  const cookie = response.headers.get('set-cookie') ?? ''
  assert.match(cookie, /quizora_session=/)
  assert.match(cookie, /Expires=Thu, 01 Jan 1970/i)
  assert.match(cookie, /Secure/i)
  assert.match(cookie, /SameSite=None/i)
})
