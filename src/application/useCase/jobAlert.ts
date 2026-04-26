import { JobAlert, JobAlertInput, JobAlertUpdateInput } from '@/domain/entities/JobAlert'
import { SupabaseJobAlertRepository } from '@/infrastructure/repositories/SupabaseJobAlertRepository'

const jobAlertRepo = new SupabaseJobAlertRepository()

function normalizeAlertInput(input: JobAlertInput) {
  return {
    ...input,
    jobTitle: input.jobTitle.trim(),
    location: input.location?.trim() || '',
    email: input.email.trim(),
    isRemote: input.isRemote ?? true,
    minMatchScore: Math.max(0, Math.min(100, input.minMatchScore ?? 70)),
  }
}

function normalizeAlertUpdate(input: JobAlertUpdateInput) {
  return {
    ...input,
    ...(input.jobTitle !== undefined ? { jobTitle: input.jobTitle.trim() } : {}),
    ...(input.location !== undefined ? { location: input.location.trim() } : {}),
    ...(input.email !== undefined ? { email: input.email.trim() } : {}),
    ...(input.minMatchScore !== undefined
      ? { minMatchScore: Math.max(0, Math.min(100, input.minMatchScore)) }
      : {}),
  }
}

export async function createJobAlertUseCase(input: JobAlertInput) {
  const normalized = normalizeAlertInput(input)

  if (!normalized.jobTitle) {
    return { alert: null, error: 'Job title alert wajib diisi' }
  }

  if (!normalized.email) {
    return { alert: null, error: 'Email alert wajib diisi' }
  }

  try {
    const alert = await jobAlertRepo.createAlert(normalized)
    return { alert, error: null }
  } catch (err) {
    return { alert: null, error: (err as Error).message }
  }
}

export async function getJobAlertsByUserIdUseCase(userId: string) {
  try {
    const alerts = await jobAlertRepo.getAlertsByUserId(userId)
    return { alerts, error: null }
  } catch (err) {
    return { alerts: [] as JobAlert[], error: (err as Error).message }
  }
}

export async function updateJobAlertUseCase(alertId: string, userId: string, input: JobAlertUpdateInput) {
  const normalized = normalizeAlertUpdate(input)

  if (normalized.jobTitle !== undefined && !normalized.jobTitle) {
    return { alert: null, error: 'Job title alert wajib diisi' }
  }

  if (normalized.email !== undefined && !normalized.email) {
    return { alert: null, error: 'Email alert wajib diisi' }
  }

  try {
    const alert = await jobAlertRepo.updateAlert(alertId, userId, normalized)
    return { alert, error: null }
  } catch (err) {
    return { alert: null, error: (err as Error).message }
  }
}

export async function deleteJobAlertUseCase(alertId: string, userId: string) {
  try {
    await jobAlertRepo.deleteAlert(alertId, userId)
    return { error: null }
  } catch (err) {
    return { error: (err as Error).message }
  }
}

export async function getDueJobAlertsUseCase(now = new Date()) {
  const alerts = await jobAlertRepo.getActiveAlerts()
  return alerts.filter((alert) => shouldSendAlert(alert, now))
}

export async function markJobAlertSentUseCase(alertId: string, sentAt: string) {
  await jobAlertRepo.markAlertSent(alertId, sentAt)
}

export function shouldSendAlert(alert: JobAlert, now = new Date()) {
  if (!alert.isActive) {
    return false
  }

  if (!alert.lastSentAt) {
    return alert.frequency === 'daily' || now.getUTCDay() === 1
  }

  const lastSent = new Date(alert.lastSentAt)
  if (Number.isNaN(lastSent.getTime())) {
    return true
  }

  const diffMs = now.getTime() - lastSent.getTime()
  const oneDayMs = 24 * 60 * 60 * 1000

  if (alert.frequency === 'daily') {
    return diffMs >= oneDayMs
  }

  return now.getUTCDay() === 1 && diffMs >= 7 * oneDayMs
}
