import { NextRequest, NextResponse } from 'next/server'
import { getDueJobAlertsUseCase, markJobAlertSentUseCase } from '@/application/useCase/jobAlert'
import { searchJobsForCVUseCase } from '@/application/useCase/job'
import { CV } from '@/domain/entities/CV'
import { sendJobAlertEmail } from '@/infrastructure/services/jobAlertEmail'
import { createAdminClient } from '@/utils/supabase/admin'

function isCronAuthorized(req: NextRequest) {
  const configuredSecret = process.env.CRON_SECRET
  if (!configuredSecret) {
    return true
  }

  const authHeader = req.headers.get('authorization')
  const bearerToken = authHeader?.replace(/^Bearer\s+/i, '')
  const headerSecret = req.headers.get('x-cron-secret')

  return bearerToken === configuredSecret || headerSecret === configuredSecret
}

function mapCV(row: Record<string, unknown>): CV {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    fileName: row.file_name ? String(row.file_name) : undefined,
    skills: Array.isArray(row.skills) ? row.skills.map((skill) => String(skill)) : [],
    experience: String(row.experience || ''),
    education: String(row.education || ''),
    rawText: String(row.raw_text || ''),
    parsedData: typeof row.parsed_data === 'object' && row.parsed_data ? (row.parsed_data as Record<string, unknown>) : {},
    createdAt: String(row.created_at || ''),
    updatedAt: String(row.updated_at || ''),
  }
}

async function getCVForUser(userId: string) {
  const supabase = createAdminClient()
  const { data, error } = await supabase.from('cvs').select('*').eq('user_id', userId).single()

  if (error || !data) {
    return null
  }

  return mapCV(data as Record<string, unknown>)
}

async function handleAlertRun(req: NextRequest) {
  if (!isCronAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized cron request' }, { status: 401 })
  }

  const now = new Date()
  const alerts = await getDueJobAlertsUseCase(now)
  const report = []
  let sent = 0

  for (const alert of alerts) {
    const cv = await getCVForUser(alert.userId)
    if (!cv) {
      report.push({ alertId: alert.id, status: 'skipped', reason: 'CV not found' })
      continue
    }

    const matches = await searchJobsForCVUseCase(
      {
        jobTitle: alert.jobTitle,
        location: alert.location,
        isRemote: alert.isRemote,
      },
      cv
    )

    const freshMatches = matches
      .filter((match) => match.matchScore >= alert.minMatchScore)
      .filter((match) => {
        if (!alert.lastSentAt) return true

        const postedAt = new Date(match.job.postedDate)
        const lastSentAt = new Date(alert.lastSentAt)
        if (Number.isNaN(postedAt.getTime()) || Number.isNaN(lastSentAt.getTime())) {
          return true
        }

        return postedAt.getTime() > lastSentAt.getTime()
      })
      .slice(0, 5)

    if (freshMatches.length === 0) {
      report.push({ alertId: alert.id, status: 'skipped', reason: 'No fresh matches' })
      continue
    }

    await sendJobAlertEmail({
      alert,
      jobs: freshMatches,
    })

    await markJobAlertSentUseCase(alert.id, now.toISOString())
    sent += 1
    report.push({ alertId: alert.id, status: 'sent', jobs: freshMatches.length })
  }

  return NextResponse.json({
    processed: alerts.length,
    sent,
    skipped: alerts.length - sent,
    runAt: now.toISOString(),
    report,
  })
}

export async function GET(req: NextRequest) {
  return handleAlertRun(req)
}

export async function POST(req: NextRequest) {
  return handleAlertRun(req)
}
