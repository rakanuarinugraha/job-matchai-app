import { SupabaseUserRepository } from '@/infrastructure/repositories/SupabaseUserRepository'

const userRepo = new SupabaseUserRepository()

export const registerUserUseCase = (email: string, password: string, fullName: string) =>
  userRepo.register(email, password, fullName)

export const loginUserUseCase = (email: string, password: string) =>
  userRepo.login(email, password)

export const logoutUserUseCase = () => userRepo.logout()
