import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/application/useCase/user'
import { updateCVUseCase } from '@/application/useCase/cv'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const body = await req.json()
  const { cv, error } = await updateCVUseCase(id, body)
  if (error) return NextResponse.json({ error }, { status: 500 })
  return NextResponse.json({ cv })
}
