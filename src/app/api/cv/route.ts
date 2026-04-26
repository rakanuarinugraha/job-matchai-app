import { NextRequest, NextResponse } from 'next/server'
import { uploadAndParseCVUseCase } from '@/application/useCase/cv'
import { getCurrentUser } from '@/application/useCase/user'

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await req.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Tidak ada file' }, { status: 400 })
    }

    if (file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Hanya PDF yang diterima' }, { status: 400 })
    }

    const fileBuffer = new Uint8Array(await file.arrayBuffer())

    const { cv, error } = await uploadAndParseCVUseCase(
      user.id,
      fileBuffer,
      file.type,
      file.name
    )

    if (error) {
      return NextResponse.json({ error }, { status: 500 })
    }

    return NextResponse.json({ cv })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 })
  }
}
