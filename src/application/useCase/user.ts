import { SupabaseUserRepository } from '@/infrastructure/repositories/SupabaseUserRepository'

const userRepo = new SupabaseUserRepository()

export const getCurrentUser = () => userRepo.getCurrentUser()
