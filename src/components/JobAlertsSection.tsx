'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { JobAlert } from '@/domain/entities/JobAlert'

function formatLastSent(value: string | null) {
  if (!value) {
    return 'Belum pernah dikirim'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'Belum pernah dikirim'
  }

  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export default function JobAlertsSection({
  initialAlerts,
  userEmail,
}: {
  initialAlerts: JobAlert[]
  userEmail: string
}) {
  const [alerts, setAlerts] = useState(initialAlerts)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [sendingId, setSendingId] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [form, setForm] = useState({
    jobTitle: '',
    location: '',
    isRemote: true,
    frequency: 'weekly' as 'daily' | 'weekly',
    email: userEmail,
    minMatchScore: 70,
  })
  const router = useRouter()

  function startEdit(alert: JobAlert) {
    setEditingId(alert.id)
    setForm({
      jobTitle: alert.jobTitle,
      location: alert.location,
      isRemote: alert.isRemote,
      frequency: alert.frequency,
      email: alert.email,
      minMatchScore: alert.minMatchScore,
    })
    setStatusMessage(null)
  }

  async function saveEdit() {
    if (!editingId) return

    const res = await fetch(`/api/job-alerts/${editingId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    const data = await res.json()
    if (!res.ok) {
      setStatusMessage(data.error || 'Gagal memperbarui alert')
      return
    }

    setAlerts((current) => current.map((alert) => (alert.id === editingId ? data.alert : alert)))
    setEditingId(null)
    setStatusMessage('Alert berhasil diperbarui.')
    router.refresh()
  }

  async function toggleActive(alert: JobAlert) {
    const res = await fetch(`/api/job-alerts/${alert.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !alert.isActive }),
    })

    const data = await res.json()
    if (!res.ok) {
      setStatusMessage(data.error || 'Gagal mengubah status alert')
      return
    }

    setAlerts((current) => current.map((item) => (item.id === alert.id ? data.alert : item)))
    setStatusMessage(alert.isActive ? 'Alert dipause.' : 'Alert diaktifkan kembali.')
    router.refresh()
  }

  async function deleteAlert(alertId: string) {
    const confirmed = window.confirm('Hapus alert ini?')
    if (!confirmed) return

    const res = await fetch(`/api/job-alerts/${alertId}`, { method: 'DELETE' })
    const data = await res.json()
    if (!res.ok) {
      setStatusMessage(data.error || 'Gagal menghapus alert')
      return
    }

    setAlerts((current) => current.filter((alert) => alert.id !== alertId))
    setStatusMessage('Alert berhasil dihapus.')
    router.refresh()
  }

  async function sendAlertNow(alertId: string) {
    setSendingId(alertId)
    setStatusMessage(null)

    try {
      const res = await fetch(`/api/job-alerts/${alertId}/send`, {
        method: 'POST',
      })
      const data = await res.json()

      if (!res.ok) {
        setStatusMessage(data.error || 'Gagal mengirim alert secara manual')
        return
      }

      if (data.alert) {
        setAlerts((current) => current.map((alert) => (alert.id === alertId ? data.alert : alert)))
      }

      setStatusMessage(data.message || 'Alert berhasil dikirim.')
      router.refresh()
    } catch {
      setStatusMessage('Terjadi masalah saat mengirim alert manual')
    } finally {
      setSendingId(null)
    }
  }

  if (alerts.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
        Belum ada job alert. Buat alert dari hasil rekomendasi job supaya lowongan baru yang match bisa dikirim otomatis ke email.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {statusMessage && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          {statusMessage}
        </div>
      )}

      {alerts.map((alert) => (
        <article key={alert.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          {editingId === alert.id ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Job Title</label>
                <input
                  value={form.jobTitle}
                  onChange={(event) => setForm((current) => ({ ...current, jobTitle: event.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Location</label>
                <input
                  value={form.location}
                  onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Frequency</label>
                <select
                  value={form.frequency}
                  onChange={(event) => setForm((current) => ({ ...current, frequency: event.target.value === 'daily' ? 'daily' : 'weekly' }))}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
                >
                  <option value="weekly">Weekly</option>
                  <option value="daily">Daily</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
                <input
                  value={form.email}
                  onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Minimum Match</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={form.minMatchScore}
                  onChange={(event) => setForm((current) => ({ ...current, minMatchScore: Number(event.target.value) }))}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isRemote}
                  onChange={(event) => setForm((current) => ({ ...current, isRemote: event.target.checked }))}
                />
                Include remote jobs
              </label>
              <div className="flex gap-2 md:col-span-2">
                <button
                  onClick={saveEdit}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  Save Changes
                </button>
                <button
                  onClick={() => setEditingId(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold text-slate-900">{alert.jobTitle}</h3>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${alert.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {alert.isActive ? 'Active' : 'Paused'}
                  </span>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    {alert.frequency === 'daily' ? 'Daily' : 'Weekly'}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {alert.location || 'All locations'} | {alert.isRemote ? 'Remote included' : 'On-site only'}
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  Dikirim ke {alert.email} | Minimum {alert.minMatchScore}% match
                </p>
                <p className="mt-1 text-xs uppercase tracking-wide text-slate-400">
                  Last sent {formatLastSent(alert.lastSentAt)}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => startEdit(alert)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Edit
                </button>
                <button
                  onClick={() => sendAlertNow(alert.id)}
                  disabled={sendingId === alert.id}
                  className="rounded-xl border border-blue-200 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {sendingId === alert.id ? 'Mengirim...' : 'Send Now'}
                </button>
                <button
                  onClick={() => toggleActive(alert)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {alert.isActive ? 'Pause' : 'Resume'}
                </button>
                <button
                  onClick={() => deleteAlert(alert.id)}
                  className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50"
                >
                  Delete
                </button>
              </div>
            </div>
          )}
        </article>
      ))}
    </div>
  )
}
