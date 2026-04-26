import { createClient } from '@/utils/supabase/server'
import { IUserRepository, AuthResult } from '@/domain/repositories/IUserRepository'
import { User } from '@/domain/entities/user'

export class SupabaseUserRepository implements IUserRepository {
  async register(email: string, password: string, fullName: string): Promise<AuthResult> {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { data: { full_name: fullName } },
    })
    if (error) return { user: null, error: { message: error.message } }
    return { user: { id: data.user!.id, email: data.user!.email!, fullName }, error: null }
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { user: null, error: { message: error.message } }
    const u = data.user
    return { user: { id: u.id, email: u.email!, fullName: u.user_metadata?.full_name ?? '' }, error: null }
  }

  async logout(): Promise<void> {
    const supabase = await createClient()
    await supabase.auth.signOut()
  }

  async getCurrentUser(): Promise<User | null> {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null
    return { id: user.id, email: user.email!, fullName: user.user_metadata?.full_name ?? '', createdAt: user.created_at }
  }
}
