'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CV } from '@/domain/entities/CV'
import { MatchResult } from '@/domain/entities/Job'

function scoreClasses(score: number) {
  if (score >= 80) return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (score >= 60) return 'bg-amber-50 text-amber-700 border-amber-200'
  return 'bg-rose-50 text-rose-700 border-rose-200'
}

function formatPostedDate(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Tanggal tidak diketahui'
  }

  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
  }).format(date)
}

type SearchCriteria = {
  jobTitle: string
  location: string
  isRemote: boolean
}

export default function JobSearchSection({
  cv,
  userEmail,
}: {
  cv: CV | null
  userEmail: string
}) {
  const [jobTitle, setJobTitle] = useState('')
  const [location, setLocation] = useState('')
  const [isRemote, setIsRemote] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<MatchResult[]>([])
  const [hasSearched, setHasSearched] = useState(false)
  const [searchMode, setSearchMode] = useState<'auto' | 'manual'>('auto')
  const [activeCriteria, setActiveCriteria] = useState<SearchCriteria | null>(null)
  const [inferredRoles, setInferredRoles] = useState<string[]>([])
  const [showAlertForm, setShowAlertForm] = useState(false)
  const [alertFrequency, setAlertFrequency] = useState<'daily' | 'weekly'>('weekly')
  const [alertEmail, setAlertEmail] = useState(userEmail)
  const [minMatchScore, setMinMatchScore] = useState(70)
  const [isSavingAlert, setIsSavingAlert] = useState(false)
  const [alertFeedback, setAlertFeedback] = useState<{ type: 'success' | 'error', message: string } | null>(null)
  const router = useRouter()
  const hasAutoFetchedRef = useRef(false)

  async function runSearch(criteria?: Partial<SearchCriteria>) {
    setError(null)
    setIsLoading(true)
    setHasSearched(true)
    setAlertFeedback(null)

    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobTitle: criteria?.jobTitle ?? jobTitle,
          location: criteria?.location ?? location,
          isRemote: criteria?.isRemote ?? isRemote,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Gagal mencari lowongan')
        return
      }

      setResults(data.matches || [])
      setSearchMode(data.mode === 'manual' ? 'manual' : 'auto')
      setActiveCriteria(data.criteria || null)
      setInferredRoles(data.inferredRoles || [])

      if (data.mode === 'auto' && !jobTitle && data.criteria?.jobTitle) {
        setJobTitle(data.criteria.jobTitle)
      }
    } catch {
      setError('Terjadi masalah saat mengambil lowongan')
    } finally {
      setIsLoading(false)
    }
  }

  async function handleCreateAlert() {
    if (!activeCriteria?.jobTitle) {
      setAlertFeedback({ type: 'error', message: 'Belum ada kriteria pencarian untuk dijadikan alert.' })
      return
    }

    setIsSavingAlert(true)
    setAlertFeedback(null)

    try {
      const res = await fetch('/api/job-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobTitle: activeCriteria.jobTitle,
          location: activeCriteria.location,
          isRemote: activeCriteria.isRemote,
          frequency: alertFrequency,
          email: alertEmail,
          minMatchScore,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        setAlertFeedback({ type: 'error', message: data.error || 'Gagal membuat job alert' })
        return
      }

      setAlertFeedback({ type: 'success', message: 'Job alert berhasil dibuat.' })
      setShowAlertForm(false)
      router.refresh()
    } catch {
      setAlertFeedback({ type: 'error', message: 'Terjadi masalah saat menyimpan job alert' })
    } finally {
      setIsSavingAlert(false)
    }
  }

  useEffect(() => {
    if (!cv?.id || hasAutoFetchedRef.current) {
      return
    }

    hasAutoFetchedRef.current = true
    void runSearch({ jobTitle: '', location: '', isRemote: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cv?.id])

  if (!cv) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
        Upload CV dulu supaya sistem bisa menghitung kecocokan pekerjaan.
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
        <p className="text-sm font-semibold text-blue-900">
          {searchMode === 'auto' ? 'Rekomendasi otomatis berdasarkan CV kamu' : 'Hasil pencarian diurutkan berdasarkan kecocokan CV'}
        </p>
        <p className="mt-1 text-sm text-blue-800/80">
          Setelah CV diparse, sistem langsung mencari lowongan dari Adzuna dan memberi ranking match. Kamu tetap bisa cari role lain secara manual di bawah.
        </p>
        {inferredRoles.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {inferredRoles.map((role) => (
              <span key={role} className="rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-medium text-blue-700">
                {role}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-3 lg:grid-cols-[2fr_1.2fr_auto]">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Target role</label>
          <input
            value={jobTitle}
            onChange={(event) => setJobTitle(event.target.value)}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none"
            placeholder="Frontend Developer"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Lokasi</label>
          <input
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none"
            placeholder="Jakarta"
          />
        </div>
        <button
          onClick={() => runSearch()}
          disabled={isLoading}
          className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
        >
          {isLoading ? 'Mencari...' : 'Cari Jobs'}
        </button>
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-600">
        <input
          type="checkbox"
          checked={isRemote}
          onChange={(event) => setIsRemote(event.target.checked)}
          className="rounded border-gray-300"
        />
        Include remote jobs
      </label>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {activeCriteria && results.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">Ingin lowongan seperti ini dikirim otomatis?</p>
              <p className="mt-1 text-sm text-slate-600">
                Buat alert untuk {activeCriteria.jobTitle}
                {activeCriteria.location ? ` di ${activeCriteria.location}` : ''} lalu sistem akan kirim top match baru ke email.
              </p>
            </div>
            <button
              onClick={() => setShowAlertForm((value) => !value)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white"
            >
              {showAlertForm ? 'Tutup Form Alert' : 'Setup Job Alert'}
            </button>
          </div>

          {showAlertForm && (
            <div className="mt-4 grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Frequency</label>
                <select
                  value={alertFrequency}
                  onChange={(event) => setAlertFrequency(event.target.value === 'daily' ? 'daily' : 'weekly')}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
                >
                  <option value="weekly">Weekly</option>
                  <option value="daily">Daily</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
                <input
                  value={alertEmail}
                  onChange={(event) => setAlertEmail(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Minimum match score</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={minMatchScore}
                  onChange={(event) => setMinMatchScore(Number(event.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={handleCreateAlert}
                  disabled={isSavingAlert}
                  className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
                >
                  {isSavingAlert ? 'Menyimpan alert...' : 'Create Alert'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {alertFeedback && (
        <div className={`rounded-xl px-4 py-3 text-sm ${alertFeedback.type === 'success' ? 'border border-emerald-200 bg-emerald-50 text-emerald-700' : 'border border-red-200 bg-red-50 text-red-700'}`}>
          {alertFeedback.message}
        </div>
      )}

      {hasSearched && !isLoading && !error && results.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center">
          <p className="text-sm font-medium text-slate-700">Belum ada lowongan yang cocok untuk pencarian ini.</p>
          <p className="mt-1 text-sm text-slate-500">Coba ubah target role, lokasi, atau nonaktifkan opsi remote.</p>
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-4">
          {results.map((result) => (
            <article key={result.job.id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-gray-900">{result.job.title}</h3>
                    <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${scoreClasses(result.matchScore)}`}>
                      {result.matchScore}% match
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-gray-600">
                    {result.job.company} | {result.job.location}
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-wide text-gray-400">
                    Diposting {formatPostedDate(result.job.postedDate)}
                  </p>
                </div>
                <a
                  href={result.job.jobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  View Job
                </a>
              </div>

              <p className="mt-4 line-clamp-3 text-sm leading-6 text-gray-600">
                {result.job.description}
              </p>

              {result.job.salary && (
                <p className="mt-3 text-sm font-medium text-slate-700">
                  Salary: <span className="font-normal text-slate-600">{result.job.salary}</span>
                </p>
              )}

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-600">
                    Matched skills ({result.matchedSkills.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {result.matchedSkills.length > 0 ? result.matchedSkills.map((skill) => (
                      <span key={skill} className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                        {skill}
                      </span>
                    )) : <span className="text-sm text-gray-400">Belum ada skill yang match kuat.</span>}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-rose-600">
                    Missing skills ({result.missingSkills.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {result.missingSkills.length > 0 ? result.missingSkills.map((skill) => (
                      <span key={skill} className="rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700">
                        {skill}
                      </span>
                    )) : <span className="text-sm text-gray-400">Tidak ada gap skill utama.</span>}
                  </div>
                </div>
              </div>

              {result.skillGapSuggestions.length > 0 && (
                <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  {result.skillGapSuggestions[0]}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
