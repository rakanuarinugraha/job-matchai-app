import Link from 'next/link'

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50">
      <main className="mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-10">
        <nav className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-600">Job Match AI</p>
            <p className="mt-1 text-sm text-slate-500">AI-powered job search autopilot</p>
          </div>
          <div className="flex gap-3">
            <Link href="/login" className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white">
              Login
            </Link>
            <Link href="/register" className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
              Get Started
            </Link>
          </div>
        </nav>

        <section className="mt-12 grid flex-1 items-center gap-10 lg:grid-cols-[1.2fr_0.9fr]">
          <div>
            <h1 className="max-w-3xl text-5xl font-semibold leading-tight text-slate-950">
              Upload CV, dapatkan job match dengan score jelas, lalu aktifkan alert untuk lowongan baru.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
              Job Match AI membantu job seeker mengubah CV menjadi rekomendasi lowongan yang relevan, lengkap dengan match score, skill gap, dan alert email otomatis.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="rounded-full bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700">
                Upload Your CV
              </Link>
              <Link href="/login" className="rounded-full border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-white">
                Masuk ke Dashboard
              </Link>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold text-slate-900">1. Upload CV</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">Upload PDF sekali, lalu sistem parse skills, experience, dan education secara otomatis.</p>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold text-slate-900">2. Match Analyzer</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">Lihat job yang paling cocok dari Adzuna dengan score, matched skills, dan missing skills.</p>
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold text-slate-900">3. Job Alerts</p>
                <p className="mt-2 text-sm leading-6 text-slate-500">Simpan alert dan dapatkan top match terbaru langsung ke email kamu.</p>
              </div>
            </div>
          </div>

          <div className="rounded-[32px] bg-gradient-to-br from-slate-950 via-blue-900 to-cyan-700 p-6 text-white shadow-2xl">
            <p className="text-sm font-semibold text-blue-100">How it works</p>
            <div className="mt-6 space-y-4">
              {[
                'Upload CV PDF dan review hasil parsing AI.',
                'Buka Match Analyzer untuk melihat ranking job otomatis.',
                'Gunakan Job Search untuk role atau lokasi lain.',
                'Buat job alert dan kirim manual atau tunggu cron berjalan.',
              ].map((item, index) => (
                <div key={item} className="rounded-2xl border border-white/10 bg-white/10 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-100">Step {index + 1}</p>
                  <p className="mt-2 text-sm leading-6 text-white">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
