import { createClient } from '@/utils/supabase/server'
import { ICVRepository } from '@/domain/repositories/ICVRepository'
import { CV, ParsedCV } from '@/domain/entities/CV'

export class SupabaseCVRepository implements ICVRepository {
  async saveCV(userId: string, parsedCV: ParsedCV, fileName?: string): Promise<CV> {
    const supabase = await createClient()
    const { data, error } = await supabase.from('cvs').upsert({
      user_id:     userId,
      file_name:   fileName,
      skills:      parsedCV.skills,
      experience:  parsedCV.experience,
      education:   parsedCV.education,
      raw_text:    parsedCV.rawText,
      parsed_data: parsedCV.parsedData,
      updated_at:  new Date().toISOString(),
    }, { onConflict: 'user_id' }).select().single()
    if (error) throw new Error(error.message)
    return this.map(data)
  }

  async getCVByUserId(userId: string): Promise<CV | null> {
    const supabase = await createClient()
    const { data } = await supabase.from('cvs').select('*').eq('user_id', userId).single()
    return data ? this.map(data) : null
  }

  async updateCV(cvId: string, updates: Partial<Pick<CV,'skills'|'experience'|'education'>>): Promise<CV> {
    const supabase = await createClient()
    const { data, error } = await supabase.from('cvs')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', cvId).select().single()
    if (error) throw new Error(error.message)
    return this.map(data)
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private map(d: any): CV {
    return {
      id: d.id, userId: d.user_id, fileName: d.file_name,
      skills: d.skills ?? [], experience: d.experience ?? '',
      education: d.education ?? '', rawText: d.raw_text ?? '',
      parsedData: d.parsed_data ?? {}, createdAt: d.created_at, updatedAt: d.updated_at,
    }
  }
}
