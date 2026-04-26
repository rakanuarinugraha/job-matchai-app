import { NextRequest, NextResponse } from 'next/server'
import { createJobAlertUseCase, getJobAlertsByUserIdUseCase } from '@/application/useCase/jobAlert'
import { getCurrentUser } from '@/application/useCase/user'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { alerts, error } = await getJobAlertsByUserIdUseCase(user.id)
  if (error) {
    return NextResponse.json({ error }, { status: 500 })
  }

  return NextResponse.json({ alerts })
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json()
  const { alert, error } = await createJobAlertUseCase({
    userId: user.id,
    jobTitle: String(body.jobTitle || ''),
    location: String(body.location || ''),
    isRemote: body.isRemote !== false,
    frequency: body.frequency === 'daily' ? 'daily' : 'weekly',
    email: String(body.email || user.email || ''),
    minMatchScore: Number(body.minMatchScore || 70),
  })

  if (error) {
    return NextResponse.json({ error }, { status: 400 })
  }

  return NextResponse.json({ alert }, { status: 201 })
}
