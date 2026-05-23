import { JobAlert } from '@/domain/entities/JobAlert'
import { MatchResult } from '@/domain/entities/Job'

type SendJobAlertEmailInput = {
  alert: JobAlert
  jobs: MatchResult[]
  recipientName?: string
}

function buildJobsUrl(alert: JobAlert) {
  const appUrl = process.env.APP_BASE_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const query = new URLSearchParams({
    jobTitle: alert.jobTitle,
    location: alert.location,
    isRemote: alert.isRemote ? 'true' : 'false',
  })

  return `${appUrl}/job-search?${query.toString()}`
}

function renderEmailHtml({ alert, jobs, recipientName }: SendJobAlertEmailInput) {
  const greeting = recipientName?.trim() ? `Hi ${recipientName},` : 'Hi,'
  const jobsUrl = buildJobsUrl(alert)
  const jobsHtml = jobs
    .map((result) => {
      const scoreColor = result.matchScore >= 80 ? '#047857' : result.matchScore >= 60 ? '#b45309' : '#be123c'

      return `
        <div style="border:1px solid #e2e8f0;border-radius:16px;padding:16px;margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;">
            <div>
              <div style="font-size:18px;font-weight:700;color:#0f172a;">${result.job.title}</div>
              <div style="margin-top:4px;font-size:14px;color:#475569;">${result.job.company} | ${result.job.location}</div>
            </div>
            <div style="font-size:13px;font-weight:700;color:${scoreColor};">${result.matchScore}% match</div>
          </div>
          <p style="margin:12px 0 0;font-size:14px;line-height:1.6;color:#475569;">${result.job.description.slice(0, 220)}...</p>
          <div style="margin-top:12px;font-size:13px;color:#0f172a;">
            Matched skills: ${result.matchedSkills.slice(0, 5).join(', ') || 'Belum terdeteksi'}
          </div>
          <a href="${result.job.jobUrl}" style="display:inline-block;margin-top:14px;padding:10px 14px;border-radius:12px;background:#0f172a;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;">
            View Job
          </a>
        </div>
      `
    })
    .join('')

  return `
    <div style="background:#f8fafc;padding:32px 16px;font-family:Arial,sans-serif;">
      <div style="max-width:680px;margin:0 auto;background:#ffffff;border-radius:24px;padding:28px;">
        <p style="margin:0 0 12px;font-size:15px;color:#0f172a;">${greeting}</p>
        <h1 style="margin:0;font-size:24px;color:#0f172a;">${jobs.length} lowongan baru cocok untuk ${alert.jobTitle}</h1>
        <p style="margin:12px 0 24px;font-size:15px;line-height:1.7;color:#475569;">
          Kami menemukan lowongan baru yang sesuai dengan CV kamu. Berikut top match berdasarkan alert ${alert.frequency}.
        </p>
        ${jobsHtml}
        <a href="${jobsUrl}" style="display:inline-block;margin-top:12px;padding:12px 18px;border-radius:14px;background:#2563eb;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;">
          View All Jobs in App
        </a>
        <p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#64748b;">
          Alert ini dikirim ke ${alert.email}. Untuk berhenti menerima alert, buka dashboard aplikasi dan pause alert kamu.
        </p>
      </div>
    </div>
  `
}

export async function sendJobAlertEmail(input: SendJobAlertEmailInput) {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.JOB_ALERT_FROM_EMAIL || 'Job Match AI <onboarding@resend.dev>'

  if (!apiKey) {
    throw new Error('RESEND_API_KEY belum diset')
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'User-Agent': 'job-match-ai/1.0',
    },
    body: JSON.stringify({
      from,
      to: input.alert.email,
      subject: `${input.jobs.length} New Job Matches for ${input.alert.jobTitle}`,
      html: renderEmailHtml(input),
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(errorText || 'Gagal mengirim email alert')
  }
}
