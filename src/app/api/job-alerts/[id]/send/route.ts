import { NextRequest, NextResponse } from 'next/server'
import { getJobAlertMatches } from '@/application/useCase/jobAlertDelivery'
import { getJobAlertsByUserIdUseCase, markJobAlertSentUseCase } from '@/application/useCase/jobAlert'
import { getCVByUserIdUseCase } from '@/application/useCase/cv'
import { getCurrentUser } from '@/application/useCase/user'
import { sendJobAlertEmail } from '@/infrastructure/services/jobAlertEmail'

type Params = {
  params: Promise<{ id: string }>
}

export async function POST(_: NextRequest, { params }: Params) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const { alerts, error } = await getJobAlertsByUserIdUseCase(user.id)

  if (error) {
    return NextResponse.json({ error }, { status: 500 })
  }

  const alert = alerts.find((item) => item.id === id)
  if (!alert) {
    return NextResponse.json({ error: 'Job alert tidak ditemukan' }, { status: 404 })
  }

  const cv = await getCVByUserIdUseCase(user.id)
  if (!cv) {
    return NextResponse.json({ error: 'Upload CV dulu sebelum mengirim alert' }, { status: 400 })
  }

  const jobs = await getJobAlertMatches(alert, cv, {
    limit: 5,
  })

  if (jobs.length === 0) {
    return NextResponse.json({
      sent: false,
      message: 'Belum ada job yang match dengan alert ini.',
    })
  }

  const sentAt = new Date().toISOString()
  await sendJobAlertEmail({
    alert,
    jobs,
  })
  await markJobAlertSentUseCase(alert.id, sentAt)

  const refreshedAlerts = await getJobAlertsByUserIdUseCase(user.id)
  const refreshedAlert = refreshedAlerts.alerts.find((item) => item.id === id) ?? {
    ...alert,
    lastSentAt: sentAt,
    updatedAt: sentAt,
  }

  return NextResponse.json({
    sent: true,
    jobs: jobs.length,
    alert: refreshedAlert,
    message: `${jobs.length} job match berhasil dikirim ke ${alert.email}.`,
  })
}
