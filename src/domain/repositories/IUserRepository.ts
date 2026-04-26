import { User } from '@/domain/entities/user'

export interface AuthResult {
  user: User | null
  error: { message: string } | null
}

export interface IUserRepository {
  register(email: string, password: string, fullName: string): Promise<AuthResult>
  login(email: string, password: string): Promise<AuthResult>
  logout(): Promise<void>
  getCurrentUser(): Promise<User | null>
}
