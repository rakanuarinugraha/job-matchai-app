'use client'
import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { CV } from '@/domain/entities/CV'

export default function CVUploadSection({
  existingCV
}: { existingCV: CV | null }) {
  const [cv, setCV] = useState<CV | null>(existingCV)
  const [isUploading, setIsUploading] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editSkills, setEditSkills] = useState('')
  const [editExp, setEditExp] = useState('')
  const [editEdu, setEditEdu] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  async function handleUpload(file: File) {
    if (file.type !== 'application/pdf') return setError('Hanya PDF yang diterima')
    if (file.size > 5 * 1024 * 1024) return setError('Maks 5MB')
    setError(null); setIsUploading(true)
    const fd = new FormData(); fd.append('file', file)
    try {
      const res = await fetch('/api/cv', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) return setError(data.error)
      setCV(data.cv)
      router.refresh()
    } catch { setError('Gagal upload, coba lagi') }
    finally { setIsUploading(false) }
  }

  function startEdit() {
    if (!cv) return
    setEditSkills(cv.skills.join(', ')); setEditExp(cv.experience); setEditEdu(cv.education)
    setIsEditing(true)
  }

  async function handleSave() {
    if (!cv) return
    const res = await fetch(`/api/cv/${cv.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        skills: editSkills.split(',').map(s => s.trim()).filter(Boolean),
        experience: editExp, education: editEdu
      })
    })
    const data = await res.json()
    if (!res.ok) return setError(data.error)
    setCV(data.cv); setIsEditing(false)
    router.refresh()
  }

  // ── Upload Area ──
  if (!cv && !isUploading) return (
    <div className="space-y-3">
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div onClick={() => fileRef.current?.click()}
        onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if(f) handleUpload(f) }}
        onDragOver={e => e.preventDefault()}
        className="cursor-pointer rounded-xl border-2 border-dashed border-gray-200 p-10 text-center hover:border-blue-400 hover:bg-blue-50 transition-all">
        <p className="font-semibold text-gray-700">Klik atau drag & drop CV kamu</p>
        <p className="text-xs text-gray-400 mt-1">PDF only · Maks 5MB</p>
        <input ref={fileRef} type="file" accept="application/pdf" className="hidden"
          onChange={e => { const f = e.target.files?.[0]; if(f) handleUpload(f) }} />
      </div>
    </div>
  )

  // ── Loading ──
  if (isUploading) return (
    <div className="text-center py-10">
      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
      <p className="mt-3 text-blue-700 font-medium">Parsing CV</p>
    </div>
  )

  // ── Edit Mode ──
  if (isEditing) return (
    <div className="space-y-3">
      <div>
        <label className="text-sm font-medium text-gray-700">Skills (pisah koma)</label>
        <textarea rows={3} value={editSkills} onChange={e => setEditSkills(e.target.value)}
          className="mt-1 w-full text-gray-700 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none" />
      </div>
      <div>
        <label className="text-sm font-medium text-gray-700">Pengalaman Kerja</label>
        <textarea rows={4} value={editExp} onChange={e => setEditExp(e.target.value)}
          className="mt-1 w-full text-gray-700 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none" />
      </div>
      <div>
        <label className="text-sm font-medium text-gray-700">Pendidikan</label>
        <textarea rows={2} value={editEdu} onChange={e => setEditEdu(e.target.value)}
          className="mt-1 w-full text-gray-700 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none" />
      </div>
      <div className="flex gap-2">
        <button onClick={handleSave} className="flex-1 rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700">Simpan</button>
        <button onClick={() => setIsEditing(false)} className="rounded-lg text-gray-700 border border-gray-300 px-4 py-2 text-sm">Batal</button>
      </div>
    </div>
  )

  // ── View Mode ──
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-green-700">✓ CV berhasil di-parse</span>
        <div className="flex gap-2">
          <button onClick={startEdit} className="text-xs border border-gray-200 rounded-lg px-3 py-1.5 text-gray-600 hover:bg-gray-50">Edit</button>
          <button onClick={() => fileRef.current?.click()} className="text-xs border border-gray-200 rounded-lg px-3 py-1.5 text-gray-600 hover:bg-gray-50">Upload Ulang</button>
          <input ref={fileRef} type="file" accept="application/pdf" className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if(f) handleUpload(f) }} />
        </div>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">Skills ({cv!.skills.length})</p>
        <div className="flex flex-wrap gap-1.5">
          {cv!.skills.map((s,i) => (
            <span key={i} className="rounded-full bg-blue-50 border border-blue-100 px-3 py-0.5 text-xs text-blue-700">{s}</span>
          ))}
        </div>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1">Pengalaman</p>
        <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{cv!.experience || '-'}</p>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1">Pendidikan</p>
        <p className="text-sm text-gray-700">{cv!.education || '-'}</p>
      </div>
    </div>
  )
}
