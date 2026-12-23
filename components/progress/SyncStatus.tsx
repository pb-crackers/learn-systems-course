'use client'
import { useProgress } from '@/hooks/useProgress'
const labels = {
  loading: 'Connecting…',
  saving: 'Saving…',
  saved: 'Synced',
  local: 'This device only',
  offline: 'Saved here · Retry sync',
  failed: 'Not synced · Retry',
  storage: 'Local save failed · Retry',
  expired: 'Sign in again',
}
export function SyncStatus() {
  const { status, retry } = useProgress()
  if (status === 'expired')
    return (
      <a className="text-sm underline" href="/">
        Sign in again
      </a>
    )
  if (['offline', 'failed', 'storage'].includes(status))
    return (
      <button type="button" className="text-xs underline text-primary" onClick={retry}>
        {labels[status]}
      </button>
    )
  return <span className="text-xs text-muted-foreground">{labels[status]}</span>
}
