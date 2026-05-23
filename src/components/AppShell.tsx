import Link from 'next/link'
import { handleLogout } from '@/app/auth-action'

type AppShellProps = {
  userName: string
  activePath: '/dashboard' | '/match-analyzer' | '/job-search'
  title: string
  description: string
  children: React.ReactNode
}

const navItems = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/match-analyzer', label: 'Match Analyzer' },
  { href: '/job-search', label: 'Job Search' },
] as const

export default function AppShell({
  userName,
  activePath,
  title,
  description,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-600">Job Match AI</p>
              <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
              <p className="text-sm text-slate-500">{description}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              {navItems.map((item) => {
                const isActive = item.href === activePath

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 lg:justify-end">
            <p className="text-sm text-slate-600">
              Halo, <span className="font-semibold text-slate-900">{userName}</span>
            </p>
            <form action={handleLogout}>
              <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">{children}</main>
    </div>
  )
}
