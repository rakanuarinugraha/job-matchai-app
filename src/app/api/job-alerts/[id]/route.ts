import { NextRequest, NextResponse } from 'next/server'
import { deleteJobAlertUseCase, updateJobAlertUseCase } from '@/application/useCase/jobAlert'
import { getCurrentUser } from '@/application/useCase/user'

type Params = {
  params: Promise<{ id: string }>
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const body = await req.json()

  const { alert, error } = await updateJobAlertUseCase(id, user.id, {
    jobTitle: body.jobTitle !== undefined ? String(body.jobTitle) : undefined,
    location: body.location !== undefined ? String(body.location) : undefined,
    isRemote: body.isRemote !== undefined ? Boolean(body.isRemote) : undefined,
    frequency: body.frequency === 'daily' || body.frequency === 'weekly' ? body.frequency : undefined,
    email: body.email !== undefined ? String(body.email) : undefined,
    minMatchScore: body.minMatchScore !== undefined ? Number(body.minMatchScore) : undefined,
    isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
  })

  if (error) {
    return NextResponse.json({ error }, { status: 400 })
  }

  return NextResponse.json({ alert })
}

export async function DELETE(_: NextRequest, { params }: Params) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const { error } = await deleteJobAlertUseCase(id, user.id)

  if (error) {
    return NextResponse.json({ error }, { status: 400 })
  }

  return NextResponse.json({ success: true })
}
