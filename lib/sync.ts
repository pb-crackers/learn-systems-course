import { update } from 'idb-keyval'
import { fresh, type Study, type UpdateStudy } from '@/types/study'

interface Snapshot {
  study: Study
  revision: number
  generation: number
}
interface Cache {
  base: Snapshot
  current: Study
}
export type Status = 'loading' | 'saving' | 'saved' | 'local' | 'offline' | 'expired' | 'failed' | 'storage'
interface LocalStore {
  base: Snapshot
  pending: Record<string, Cache>
}
const key = 'systems-field-guide'
const endpoint = '/api/progress/state'

// Rebase only edits made since this device's last acknowledged snapshot.
export function merge(base: Study, local: Study, remote: Study): Study {
  if (local === base) return remote
  const result = { ...remote }
  if (local.cursor !== base.cursor && (local.cursor?.at ?? 0) > (remote.cursor?.at ?? 0))
    result.cursor = local.cursor
  if (local.mode !== base.mode) result.mode = local.mode
  for (const field of ['attempts', 'checks', 'labs', 'notes', 'lessons'] as const) {
    if (base[field] === local[field]) continue
    const changed = new Set([...Object.keys(local[field]), ...Object.keys(base[field])])
    Object.assign(result, { [field]: { ...remote[field] } })
    for (const id of changed) {
      if (local[field][id] === base[field][id]) continue
      if (
        field === 'notes' &&
        remote.notes[id] !== base.notes[id] &&
        remote.notes[id] !== local.notes[id] &&
        remote.notes[id]
      ) {
        const note = local.notes[id] ?? ''
        if (!note || remote.notes[id] === note) continue
        let slot = 1
        while (result.notes[`${id}:conflict:${slot}`] && result.notes[`${id}:conflict:${slot}`] !== note)
          slot++
        result.notes[`${id}:conflict:${slot}`] = note
      } else if (field === 'lessons' && remote.lessons[id] && local.lessons[id]) {
        const a = local.lessons[id],
          b = remote.lessons[id]
        result.lessons[id] = {
          ...b,
          ...a,
          completed: a.completed || b.completed,
          quizPassed: a.quizPassed || b.quizPassed,
          exercisesCompleted: [...new Set([...a.exercisesCompleted, ...b.exercisesCompleted])],
        }
      } else if (field === 'labs' && (remote.labs[id]?.at ?? 0) > (local.labs[id]?.at ?? 0)) continue
      else if (Object.hasOwn(local[field], id)) Object.assign(result[field], { [id]: local[field][id] })
      else delete result[field][id]
    }
  }
  return result
}

// Reset fences stale attempts, never the notebook (including pending offline edits).
export function reconcile(cache: Cache, next: Snapshot) {
  if (cache.base.generation === next.generation) return merge(cache.base.study, cache.current, next.study)
  if (cache.base.study.notes === cache.current.notes) return next.study
  return merge(cache.base.study, { ...cache.base.study, notes: cache.current.notes }, next.study)
}

export class StudySync {
  base: Snapshot = { study: fresh, revision: 0, generation: 0 }
  current = fresh
  ready = false
  status: Status = 'loading'
  active = false
  durable = false
  private busy = false
  private writer = crypto.randomUUID()
  private timer?: number
  private localOnly = process.env.NODE_ENV === 'development'
  constructor(private notify: () => void) {}
  private publish(status: Status) {
    this.status = status
    this.notify()
  }
  private persist() {
    const current = this.current
    this.durable = false
    const base = this.base
    void update<LocalStore>(key, (stored) => {
      const pending = stored?.pending ?? {}
      if (current === base.study) delete pending[this.writer]
      else pending[this.writer] = { base, current }
      return { base: stored && stored.base.revision > base.revision ? stored.base : base, pending }
    })
      .then(() => {
        if (current === this.current) this.durable = true
      })
      .catch(() => {
        if (current === this.current) this.publish('storage')
      })
  }
  async init() {
    this.active = true
    // Atomically claim pending edits. Other tabs keep their own outboxes when writing again.
    await update<LocalStore>(key, (stored) => {
      if (!stored) return { base: this.base, pending: {} }
      this.base = stored.base
      this.current = stored.base.study
      for (const edits of Object.values(stored.pending)) {
        this.current = reconcile(edits, { ...this.base, study: this.current })
      }
      this.durable = true
      const pending =
        this.current === this.base.study ? {} : { [this.writer]: { base: this.base, current: this.current } }
      return { base: this.base, pending }
    }).catch(() => {
      this.durable = false
    })
    if (!this.active || this.ready) return
    await this.flush()
  }
  stop() {
    this.active = false
    clearTimeout(this.timer)
  }
  update: UpdateStudy = (fn) => {
    if (!this.ready) return
    const next = fn(this.current)
    if (next === this.current) return
    this.current = next
    this.persist()
    this.publish(this.localOnly ? 'local' : 'saving')
    this.schedule(350)
  }
  private schedule(ms: number) {
    clearTimeout(this.timer)
    if (this.active) this.timer = window.setTimeout(() => void this.flush(), ms)
  }
  async flush(reset = false, retries = 0): Promise<boolean> {
    if (this.busy || !this.active || (reset && this.current !== this.base.study && !this.localOnly))
      return false
    if (this.localOnly) {
      if (reset) {
        this.current = { ...fresh, notes: this.current.notes }
        this.persist()
      }
      this.ready = true
      this.publish('local')
      return true
    }
    this.busy = true
    const sent = this.current
    const writing = reset || this.base.study !== sent
    try {
      const response = await fetch(endpoint, {
        method: writing ? 'PUT' : 'GET',
        signal: AbortSignal.timeout(8000),
        ...(writing
          ? {
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({
                ...this.base,
                study: reset
                  ? { ...fresh, notes: sent.notes }
                  : {
                      ...sent,
                      attempts:
                        sent.attempts === this.base.study.attempts
                          ? {}
                          : Object.fromEntries(
                              Object.entries(sent.attempts).filter(([id]) => !this.base.study.attempts[id]),
                            ),
                    },
                reset,
              }),
            }
          : {}),
      })
      if (response.status === 401) {
        this.publish('expired')
        return false
      }
      if (response.status >= 500 || response.status === 429) throw Error('Temporarily unavailable')
      if (!response.ok && response.status !== 409) {
        this.publish('failed')
        return false
      }
      const next: Snapshot = await response.json()
      if (writing && response.ok && !reset) next.study = sent
      this.current = reconcile(
        { base: response.ok ? { ...this.base, study: sent } : this.base, current: this.current },
        next,
      )
      this.base = next
      this.ready = true
      this.persist()
      if (this.current !== next.study) {
        this.publish('saving')
        this.schedule(200)
      } else this.publish('saved')
      return response.ok
    } catch {
      if (retries < 2 && this.active) {
        clearTimeout(this.timer)
        this.timer = window.setTimeout(
          () => void this.flush(false, retries + 1),
          1000 * 2 ** retries + Math.random() * 400,
        )
      }
      if (this.durable) this.ready = true
      this.publish(this.durable ? 'offline' : 'failed')
      return false
    } finally {
      this.busy = false
    }
  }
}
