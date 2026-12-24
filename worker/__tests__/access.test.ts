// @vitest-environment node
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { afterAll, expect, it, vi } from 'vitest'
import worker, { type Env } from '../index'

const issuer = 'https://pb-crackers.cloudflareaccess.com'
const aud = '57db7520ede90b99908cd7b1ef5024d842c50884adf92310999922de1dedb106'
const email = 'owner@example.com'
const { publicKey, privateKey } = await generateKeyPair('RS256')
const publicJwk = await exportJWK(publicKey)
vi.stubGlobal('fetch', async (url: string) => {
  expect(String(url)).toBe(`${issuer}/cdn-cgi/access/certs`)
  return Response.json({ keys: [{ ...publicJwk, kid: 'test' }] })
})
afterAll(() => vi.unstubAllGlobals())
const env: Env = {
  OWNER_EMAIL: email,
  ASSETS: { fetch: async () => new Response('course') },
  get DB(): never { throw new Error('Unexpected database access') },
  get AI(): never { throw new Error('Unexpected tutor access') },
  get LIMIT(): never { throw new Error('Unexpected rate limit access') },
}
const origin = 'https://course.example.com'
const sign = (claims = {}, key = privateKey) =>
  new SignJWT({ type: 'app', email, aud: [aud], iss: issuer, exp: Math.floor(Date.now() / 1000) + 60, ...claims })
    .setProtectedHeader({ alg: 'RS256', kid: 'test' }).sign(key)
const load = (token: string) => worker.fetch(new Request(origin, { headers: { 'cf-access-jwt-assertion': token } }), env)

it('serves the signed owner without a second login or session cookie', async () => {
  const response = await load(await sign({ email: email.toUpperCase() }))
  expect(await response.text()).toBe('course')
  expect(response.headers.has('set-cookie')).toBe(false)
})
it.each([{ type: 'org' }, { iss: 'https://other.example.com' }, { aud: ['other'] }, { exp: 1 }, { exp: undefined }, { email: 'someone@example.com' }])('denies signed claims %j', async claims => {
  expect((await load(await sign(claims))).status).toBe(403)
})
it('rejects an invalid signature and a malformed assertion', async () => {
  const other = await generateKeyPair('RS256')
  expect((await load(await sign({}, other.privateKey))).status).toBe(403)
  expect((await load('invalid')).status).toBe(403)
})
it.each(['/', '/api/progress/state', '/api/tutor', '/login'])('denies %s without Access despite cookie and email header', async path => {
  const response = await worker.fetch(new Request(origin + path, {
    method: ['/login', '/api/tutor'].includes(path) ? 'POST' : 'GET',
    headers: { origin, cookie: '__Host-course=old', 'cf-access-authenticated-user-email': email },
  }), env)
  expect(response.status).toBe(403)
  expect(response.headers.get('cache-control')).toContain('no-store')
})
