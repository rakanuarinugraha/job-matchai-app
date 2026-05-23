import { redirect } from 'next/navigation'
import Link from 'next/link'
import CVUploadSection from '@/components/CVUploadSection'
import JobAlertsSection from '@/components/JobAlertsSection'
import AppShell from '@/components/AppShell'
import { getJobAlertsByUserIdUseCase } from '@/application/useCase/jobAlert'
import { getCVByUserIdUseCase } from '@/application/useCase/cv'
import { getCurrentUser } from '@/application/useCase/user'

export default async function DashboardPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const cv = await getCVByUserIdUseCase(user.id)
  const { alerts } = await getJobAlertsByUserIdUseCase(user.id)
  const activeAlerts = alerts.filter((alert) => alert.isActive)

  return (
    <AppShell
      userName={user.fullName}
      activePath="/dashboard"
      title="Dashboard"
      description="Upload your CV, get alerts, and follow the steps to find a job."
    >
      <section className="rounded-[28px] bg-gradient-to-r from-slate-950 via-blue-900 to-cyan-700 px-6 py-8 text-white shadow-xl">
        <p className="text-sm text-blue-100">Welcome back</p>
        <h2 className="mt-2 max-w-2xl text-3xl font-semibold leading-tight">
          Upload your CV here and let us match you with the best job.
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100/90">
          Upload and review your CV, see the auto-match results in the Match Analyzer, and use the Job Search to explore new roles manually.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/match-analyzer" className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-blue-50">
            Open Match Analyzer
          </Link>
          <Link href="/job-search" className="rounded-full border border-white/30 px-4 py-2 text-sm font-medium text-white hover:bg-white/10">
            Start New Job Search
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">CV status</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{cv ? 'Ready' : 'Need upload'}</p>
          <p className="mt-2 text-sm text-slate-500">
            {cv ? `${cv.skills.length} skill succesfully extracted from your CV and ready to be used for matching.` : 'Upload your CV in PDF to start getting job recommendations.'}
          </p>
        </article>

        <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Active alerts</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{activeAlerts.length}</p>
          <p className="mt-2 text-sm text-slate-500">
            Active alerts will be sent automatically to your email.
          </p>
        </article>

        <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Next step</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{cv ? 'Analyze jobs' : 'Upload CV'}</p>
          <p className="mt-2 text-sm text-slate-500">
            {cv ? 'Open the Match Analyzer to see automatic job rankings based on your CV.' : 'Once the upload is complete, the system will prepare the match results automatically.'}
          </p>
        </article>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-slate-900">Your CV</h3>
          <p className="text-sm text-slate-500">
            Upload the PDF, check the results, edit if necessary.
          </p>
        </div>
        <CVUploadSection existingCV={cv} />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-[28px] bg-gradient-to-r from-slate-950 via-blue-900 to-cyan-700 px-6 py-8 text-white shadow-xl">
          <p className="text-sm text-blue-100">Match Analyzer</p>
          <h3 className="mt-2 text-2xl font-semibold">Auto-match from your CV</h3>
          <p className="mt-3 text-sm leading-6 text-blue-100/90">
            Check the auto-match results in Match Analyzer to see most relevant jobs for you.
          </p>
          <Link href="/match-analyzer" className="mt-5 inline-flex rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-blue-50">
            See Match Results
          </Link>
        </article>

        <article className="rounded-3xl bg-gradient-to-r from-slate-950 via-blue-900 to-cyan-700 px-6 py-8 text-white shadow-xl">
          <p className="text-sm text-blue-100">Manual Job Search</p>
          <h3 className="mt-2 text-2xl font-semibold">Search your desired role manually</h3>
          <p className="mt-3 text-sm leading-6 text-blue-100/90">
            If you want to explore roles that differ from the auto-match results, go to the Job Search and search based on your desired role.
          </p>
          <Link href="/job-search" className="mt-5 inline-flex rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-blue-50">
            Start New Search
          </Link>
        </article>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-slate-900">Job Alerts</h3>
        </div>
        <JobAlertsSection initialAlerts={alerts} userEmail={user.email} />
      </section>
    </AppShell>
  )
}
