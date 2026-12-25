'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { BookOpen, CalendarDays, Layers, Moon, NotebookPen, Search, SquareTerminal, Sun } from 'lucide-react'
import { SyncStatus } from '@/components/progress/SyncStatus'
import type { Module } from '@/types/content'
import { cn } from '@/lib/utils'
import { SidebarFooter } from './SidebarFooter'

const destinations = [
  { href: '/', label: 'Today', icon: CalendarDays },
  { href: '/course', label: 'Course', icon: BookOpen },
  { href: '/practice', label: 'Review', icon: Layers },
  { href: '/labs', label: 'Labs', icon: SquareTerminal },
  { href: '/notebook', label: 'Notebook', icon: NotebookPen },
]

export function SidebarClient({ modules }: { modules: Pick<Module, 'order' | 'slug' | 'title'>[] }) {
  const pathname = usePathname().replace(/\/$/, '') || '/'
  const { resolvedTheme, setTheme } = useTheme()
  const currentModule = pathname.split('/')[2]

  return (
    <header className="border-b bg-rail pt-[env(safe-area-inset-top)] lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-b-0 lg:px-4">
      <div className="flex items-center gap-1 px-3 py-1 lg:block lg:px-1 lg:pt-7 lg:pb-4">
        <Link href="/" className="mr-auto flex min-h-11 items-center gap-2 font-serif text-lg tracking-tight lg:w-fit lg:text-[1.375rem]">
          <svg viewBox="0 0 32 32" aria-hidden="true" className="size-7 shrink-0 text-primary lg:size-8" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" fill="none">
            <path d="m2 10 14-8 14 8-14 8z" fill="currentColor" />
            <path d="m2 15 14 8 14-8m-28 5 14 8 14-8" />
            <path d="m10 10 6-3 6 3-6 3z" fill="var(--rail)" stroke="none" />
          </svg>
          Learn Systems
        </Link>
        <button type="button" onClick={() => document.dispatchEvent(new Event('open-search'))} aria-label="Search lessons" className="flex size-11 items-center justify-center gap-2 rounded-md text-sm text-muted-foreground hover:bg-muted hover:text-foreground lg:mt-6 lg:h-10 lg:w-full lg:justify-start lg:border lg:bg-background lg:px-3">
          <Search size={17} />
          <span className="hidden lg:inline">Search lessons</span>
          <kbd className="ml-auto hidden text-xs lg:inline">⌘ K</kbd>
        </button>
        <button type="button" onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')} className="flex size-11 items-center justify-center gap-2 rounded-md hover:bg-muted lg:absolute lg:top-7 lg:right-2">
          <Moon size={17} className="dark:hidden" /><span className="sr-only dark:hidden">Use dark theme</span>
          <Sun size={17} className="hidden dark:block" /><span className="sr-only hidden dark:block">Use light theme</span>
        </button>
        <SidebarFooter />
      </div>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-rail px-1 pt-1 pb-[env(safe-area-inset-bottom)] lg:static lg:block lg:space-y-1 lg:border-0 lg:p-0">
        {destinations.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href === '/course' && pathname.startsWith('/modules/'))
          return (
            <Link key={href} href={href} prefetch={false} aria-current={active ? 'page' : undefined} className={cn(
              'flex min-h-16 flex-col items-center justify-center gap-1 rounded-md text-[0.675rem] lg:min-h-10 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-sm',
              active ? 'bg-accent font-semibold text-accent-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}>
              <Icon size={18} strokeWidth={active ? 2.25 : 1.7} />{label}
            </Link>
          )
        })}
      </nav>
      <nav aria-label="Course map" className="mt-5 hidden min-h-0 flex-1 overflow-y-auto border-t py-5 lg:block">
        <Link className="block px-3 pb-2 text-sm font-semibold hover:text-primary" href="/course">Course map</Link>
        {modules.map(mod => (
          <Link key={mod.slug} href={`/modules/${mod.slug}`} prefetch={false} aria-current={currentModule === mod.slug ? 'location' : undefined} className="flex items-baseline gap-3 rounded-md px-3 py-2 text-[0.8125rem] text-muted-foreground hover:bg-muted hover:text-foreground aria-current:font-semibold aria-current:text-primary">
            <span className="font-mono text-xs">{String(mod.order).padStart(2, '0')}</span>
            {mod.title}
          </Link>
        ))}
      </nav>
      <div className="px-4 pb-2 text-xs text-muted-foreground [overflow-wrap:anywhere] lg:border-t lg:py-5 lg:pr-12 lg:pl-3">
        <SyncStatus />
      </div>
    </header>
  )
}
