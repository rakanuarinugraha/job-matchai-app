import { JobAlert, JobAlertInput, JobAlertUpdateInput } from '@/domain/entities/JobAlert'

export interface IJobAlertRepository {
  createAlert(input: JobAlertInput): Promise<JobAlert>
  getAlertsByUserId(userId: string): Promise<JobAlert[]>
  updateAlert(alertId: string, userId: string, input: JobAlertUpdateInput): Promise<JobAlert>
  deleteAlert(alertId: string, userId: string): Promise<void>
  getActiveAlerts(): Promise<JobAlert[]>
  markAlertSent(alertId: string, sentAt: string): Promise<void>
}
