import { Sidebar } from './Sidebar'

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:pl-64">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-card focus:p-3">
        Skip to content
      </a>
      <Sidebar />
      <main id="main" tabIndex={-1} className="pb-(--nav-clearance) focus:outline-none">
        {children}
      </main>
    </div>
  )
}
