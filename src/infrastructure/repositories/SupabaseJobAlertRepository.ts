import { JobAlert, JobAlertInput, JobAlertUpdateInput } from '@/domain/entities/JobAlert'
import { IJobAlertRepository } from '@/domain/repositories/IJobAlertRepository'
import { createAdminClient } from '@/utils/supabase/admin'
import { createClient } from '@/utils/supabase/server'

export class SupabaseJobAlertRepository implements IJobAlertRepository {
  async createAlert(input: JobAlertInput): Promise<JobAlert> {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('job_alerts')
      .insert({
        user_id: input.userId,
        job_title: input.jobTitle,
        location: input.location?.trim() || null,
        is_remote: input.isRemote ?? true,
        frequency: input.frequency,
        email: input.email,
        min_match_score: input.minMatchScore ?? 70,
      })
      .select()
      .single()

    if (error) throw new Error(error.message)
    return this.map(data)
  }

  async getAlertsByUserId(userId: string): Promise<JobAlert[]> {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('job_alerts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) throw new Error(error.message)
    return (data || []).map((item) => this.map(item))
  }

  async updateAlert(alertId: string, userId: string, input: JobAlertUpdateInput): Promise<JobAlert> {
    const supabase = await createClient()
    const payload = {
      ...(input.jobTitle !== undefined ? { job_title: input.jobTitle } : {}),
      ...(input.location !== undefined ? { location: input.location.trim() || null } : {}),
      ...(input.isRemote !== undefined ? { is_remote: input.isRemote } : {}),
      ...(input.frequency !== undefined ? { frequency: input.frequency } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.minMatchScore !== undefined ? { min_match_score: input.minMatchScore } : {}),
      ...(input.isActive !== undefined ? { is_active: input.isActive } : {}),
      ...(input.lastSentAt !== undefined ? { last_sent_at: input.lastSentAt } : {}),
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabase
      .from('job_alerts')
      .update(payload)
      .eq('id', alertId)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) throw new Error(error.message)
    return this.map(data)
  }

  async deleteAlert(alertId: string, userId: string): Promise<void> {
    const supabase = await createClient()
    const { error } = await supabase
      .from('job_alerts')
      .delete()
      .eq('id', alertId)
      .eq('user_id', userId)

    if (error) throw new Error(error.message)
  }

  async getActiveAlerts(): Promise<JobAlert[]> {
    const supabase = createAdminClient()
    const { data, error } = await supabase
      .from('job_alerts')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: true })

    if (error) throw new Error(error.message)
    return (data || []).map((item) => this.map(item))
  }

  async markAlertSent(alertId: string, sentAt: string): Promise<void> {
    const supabase = createAdminClient()
    const { error } = await supabase
      .from('job_alerts')
      .update({
        last_sent_at: sentAt,
        updated_at: new Date().toISOString(),
      })
      .eq('id', alertId)

    if (error) throw new Error(error.message)
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private map(row: any): JobAlert {
    return {
      id: row.id,
      userId: row.user_id,
      jobTitle: row.job_title,
      location: row.location || '',
      isRemote: Boolean(row.is_remote),
      frequency: row.frequency,
      email: row.email,
      minMatchScore: row.min_match_score ?? 70,
      isActive: row.is_active ?? true,
      lastSentAt: row.last_sent_at ?? null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  }
}
