import { redirect } from 'next/navigation'
import CVUploadSection from '@/components/CVUploadSection'
import JobAlertsSection from '@/components/JobAlertsSection'
import JobSearchSection from '@/components/JobSearchSection'
import { getJobAlertsByUserIdUseCase } from '@/application/useCase/jobAlert'
import { handleLogout } from '../auth-action'
import { getCVByUserIdUseCase } from '@/application/useCase/cv'
import { getCurrentUser } from '@/application/useCase/user'

export default async function DashboardPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const cv = await getCVByUserIdUseCase(user.id)
  const { alerts } = await getJobAlertsByUserIdUseCase(user.id)

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-600">Job Match AI</p>
            <h1 className="text-lg font-semibold text-slate-900">Dashboard</h1>
          </div>
          <form action={handleLogout}>
            <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">
              Keluar
            </button>
          </form>
        </div>
      </nav>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <section className="rounded-[28px] bg-gradient-to-r from-slate-950 via-blue-900 to-cyan-700 px-6 py-8 text-white shadow-xl">
          <p className="text-sm text-blue-100">Halo, {user.fullName}</p>
          <h2 className="mt-2 max-w-2xl text-3xl font-semibold leading-tight">
            Upload CV, dapatkan rekomendasi job otomatis, lalu aktifkan alert untuk lowongan baru yang paling match.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100/90">
            Flow utamanya sekarang: parse CV, tampilkan hasil, ranking job dari Adzuna berdasarkan kecocokan CV, lalu simpan alert untuk update berikutnya.
          </p>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-slate-900">CV Kamu</h3>
            <p className="text-sm text-slate-500">
              Upload PDF, cek hasil parse, lalu edit jika ada data yang perlu dirapikan.
            </p>
          </div>
          <CVUploadSection existingCV={cv} />
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-slate-900">Job Recommendations</h3>
            <p className="text-sm text-slate-500">
              Setelah CV ter-parse, lowongan langsung diambil dari Adzuna API dan diurutkan berdasarkan score kecocokan dengan CV kamu.
            </p>
          </div>
          <JobSearchSection key={cv?.updatedAt ?? 'no-cv'} cv={cv} userEmail={user.email} />
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-slate-900">Job Alerts</h3>
            <p className="text-sm text-slate-500">
              Alert dibuat dari kriteria pencarian yang paling relevan dengan CV kamu, lalu bisa di-manage langsung dari dashboard.
            </p>
          </div>
          <JobAlertsSection initialAlerts={alerts} userEmail={user.email} />
        </section>
      </main>
    </div>
  )
}
