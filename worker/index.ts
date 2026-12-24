import { createRemoteJWKSet, errors, jwtVerify } from 'jose'
import type { D1Database } from '@cloudflare/workers-types'
import { progress } from './store'
import { tutor } from './tutor'

export interface Env {
  OWNER_EMAIL: string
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
// Static Assets' internal router does not forward ctx.access.
const issuer = 'https://pb-crackers.cloudflareaccess.com'
const audience = '57db7520ede90b99908cd7b1ef5024d842c50884adf92310999922de1dedb106'
const keys = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer))

async function isOwner(request: Request, env: Env) {
  const token = request.headers.get('cf-access-jwt-assertion')
  if (!token || !env.OWNER_EMAIL) return false
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer, audience, algorithms: ['RS256'], requiredClaims: ['exp'],
    })
    return payload.type === 'app' && typeof payload.email === 'string'
      && payload.email.toLowerCase() === env.OWNER_EMAIL.toLowerCase()
  } catch (error) {
    if (error instanceof errors.JOSEError && !(error instanceof errors.JWKSTimeout)) return false
    throw error
  }
}

async function handle(request: Request, env: Env) {
  const { pathname, origin } = new URL(request.url)
  const writing = !['GET', 'HEAD'].includes(request.method)
  if (writing && request.headers.get('origin') !== origin) return new Response('Forbidden', { status: 403 })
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
export function courseWorker(authorize: typeof isOwner) {
  async function fetch(request: Request, env: Env) {
    try {
      const response = await authorize(request, env)
        ? await handle(request, env)
        : Response.json({ error: 'Cloudflare Access sign-in required.' }, { status: 403 })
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
  }
  return { fetch }
}

export default courseWorker(isOwner)
