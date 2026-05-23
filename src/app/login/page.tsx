import Link from 'next/link'
import { handleLogin } from '../auth-action'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string, next?: string }> }) {
  const { error, next } = await searchParams
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg space-y-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">Selamat Datang</h2>
          <p className="mt-1 text-sm text-gray-500">Masuk ke akun Job Matcher kamu</p>
        </div>
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {decodeURIComponent(error)}
          </div>
        )}
        <form action={handleLogin} className="space-y-4">
          <input type="hidden" name="next" value={next || '/dashboard'} />
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Email</label>
            <input name="email" type="email" required placeholder="nama@email.com"
              className="block w-full text-gray-700 rounded-lg border border-gray-300 px-3 py-2.5 text-sm
                         focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Password</label>
            <input name="password" type="password" required placeholder="••••••••"
              className="block w-full text-gray-700 rounded-lg border border-gray-300 px-3 py-2.5 text-sm
                         focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" />
          </div>
          <button type="submit"
            className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            Masuk
          </button>
        </form>
        <p className="text-center text-sm text-gray-500">
          Belum punya akun?{' '}
          <Link href="/register" className="font-medium text-blue-600 hover:underline">Daftar gratis</Link>
        </p>
      </div>
    </div>
  )
}
