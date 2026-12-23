import type { Metadata, Viewport } from 'next'
import { ThemeProvider } from 'next-themes'
import { ProgressProvider } from '@/components/progress/ProgressProvider'
import { AppShell } from '@/components/layout/AppShell'
import { SearchProvider } from '@/components/search/SearchProvider'
import './globals.css'

export const viewport: Viewport = { viewportFit: 'cover' }

export const metadata: Metadata = {
  title: { default: 'Learn Systems', template: '%s · Learn Systems' },
  description: 'A field guide to programming languages, computer systems and operations.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <ProgressProvider>
            <SearchProvider />
            <AppShell>{children}</AppShell>
          </ProgressProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
