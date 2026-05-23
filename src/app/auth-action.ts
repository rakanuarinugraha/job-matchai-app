'use server'
import { registerUserUseCase, loginUserUseCase, logoutUserUseCase } from '@/application/useCase/auth'
import { redirect } from 'next/navigation'

export async function handleRegister(formData: FormData) {
  const email    = formData.get('email') as string
  const password = formData.get('password') as string
  const fullName = formData.get('fullName') as string
  const next     = String(formData.get('next') || '/dashboard')
  const { error } = await registerUserUseCase(email, password, fullName)
  if (error) redirect('/register?error=' + encodeURIComponent(error.message))
  redirect(next)
}

export async function handleLogin(formData: FormData) {
  const email    = formData.get('email') as string
  const password = formData.get('password') as string
  const next     = String(formData.get('next') || '/dashboard')
  const { error } = await loginUserUseCase(email, password)
  if (error) redirect('/login?error=' + encodeURIComponent(error.message))
  redirect(next)
}

export async function handleLogout() {
  await logoutUserUseCase()
  redirect('/login')
}
