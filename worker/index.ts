import { SignJWT, jwtVerify } from 'jose'
import type { D1Database } from '@cloudflare/workers-types'
import { progress } from './store'
import { tutor } from './tutor'

export interface Env {
  COURSE_KEY: string
  DB: D1Database
  ASSETS: { fetch(input: Request | URL): Promise<Response> }
  LIMIT: { limit(input: { key: string }): Promise<{ success: boolean }> }
  AI: { run(model: string, input: unknown, options: { signal: AbortSignal }): Promise<unknown> }
}
const privateHeaders = {
  'cache-control': 'private, no-store',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'same-origin',
}
function login(failed = false) {
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Learn Systems · Sign in</title>
<style>*{box-sizing:border-box}body{background:#f7f6f0;color:#162b34;font:17px/1.5 system-ui;margin:auto;padding:15vh 24px;max-width:470px}h1{font:clamp(40px,9vw,62px) Georgia;letter-spacing:-.04em;margin:16px 0 44px}small{color:#0c6176;font:13px monospace}input,button{display:block;width:100%;font:inherit;border:1px solid #a6aca9;background:white;padding:14px;border-radius:7px;margin:10px 0 16px}button{color:white;background:#145777;border:none;cursor:pointer}p{color:#a43320}</style>
<main><small>01 — PRIVATE FIELD GUIDE</small><h1>Learn Systems</h1><form action="/login" method="post"><label>Course access code<input name="code" type="password" required autocomplete="current-password" maxlength="128"></label>${failed ? '<p role="alert">That code didn’t match. Try again.</p>' : ''}<button>Open field guide →</button></form></main></html>`,
    { status: 401, headers: { ...privateHeaders, 'content-type': 'text/html;charset=utf-8' } },
  )
}

async function handle(request: Request, env: Env) {
  if (!env.COURSE_KEY) return new Response('Private deployment not configured', { status: 503 })
  const { pathname, origin } = new URL(request.url)
  const key = new TextEncoder().encode(env.COURSE_KEY)
  const writing = !['GET', 'HEAD'].includes(request.method)
  if (writing && request.headers.get('origin') !== origin) return new Response('Forbidden', { status: 403 })
  if (pathname === '/login' && request.method === 'POST') {
    if (!(await env.LIMIT.limit({ key: `login:${request.headers.get('cf-connecting-ip')}` })).success)
      return new Response('Try again in one minute.', { status: 429 })
    const form = await request.formData().catch(() => null)
    if (form?.get('code') !== env.COURSE_KEY) return login(true)
    const token = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('owner')
      .setAudience(origin)
      .setIssuedAt()
      .setExpirationTime('30d')
      .sign(key)
    return new Response(null, {
      status: 303,
      headers: {
        location: '/',
        'set-cookie': `__Host-course=${token}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`,
      },
    })
  }
  const token = request.headers.get('cookie')?.match(/(?:^|;\s*)__Host-course=([^;]+)/)?.[1]
  const session =
    token &&
    (await jwtVerify(token, key, { algorithms: ['HS256'], subject: 'owner', audience: origin }).catch(
      () => null,
    ))
  if (!session)
    return pathname.startsWith('/api/')
      ? Response.json({ error: 'Sign in again.' }, { status: 401 })
      : login()
  if (!pathname.startsWith('/api/')) {
    if (writing) return new Response(null, { status: 405 })
    return env.ASSETS.fetch(request)
  }
  if (writing && !request.headers.get('content-type')?.startsWith('application/json'))
    return new Response(null, { status: 415 })
  if (pathname === '/api/progress/state') return progress(request, env.DB, 'owner')
  if (pathname === '/api/tutor' && request.method === 'POST') {
    if (!(await env.LIMIT.limit({ key: 'tutor' })).success)
      return Response.json({ error: 'Try again in a minute.' }, { status: 429 })
    return tutor(request, env)
  }
  return new Response(null, { status: 404 })
}
export default {
  async fetch(request: Request, env: Env) {
    try {
      const response = await handle(request, env)
      const headers = new Headers(response.headers)
      for (const [key, value] of Object.entries(privateHeaders)) headers.set(key, value)
      return new Response(response.body, { headers, status: response.status })
    } catch (error) {
      console.error(
        'Course request failed',
        request.headers.get('cf-ray'),
        error instanceof Error ? error.name : 'unknown',
      )
      return Response.json(
        { error: 'Unable to complete the request.' },
        { status: 503, headers: privateHeaders },
      )
    }
  },
}
