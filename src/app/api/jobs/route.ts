import { NextRequest, NextResponse } from 'next/server'
import { getCVByUserIdUseCase } from '@/application/useCase/cv'
import { getRecommendedJobsForCVUseCase, searchJobsForCVUseCase } from '@/application/useCase/job'
import { getCurrentUser } from '@/application/useCase/user'

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const jobTitle = String(body.jobTitle || '').trim()
    const location = String(body.location || '').trim()
    const isRemote = Boolean(body.isRemote)

    const cv = await getCVByUserIdUseCase(user.id)
    if (!cv) {
      return NextResponse.json({ error: 'Upload CV dulu sebelum cari pekerjaan' }, { status: 400 })
    }

    if (!jobTitle) {
      const recommendations = await getRecommendedJobsForCVUseCase(cv)

      return NextResponse.json({
        matches: recommendations.matches,
        criteria: recommendations.criteria,
        inferredRoles: recommendations.inferredJobTitles,
        mode: 'auto',
      })
    }

    const matches = await searchJobsForCVUseCase({ jobTitle, location, isRemote }, cv)
    return NextResponse.json({
      matches,
      criteria: { jobTitle, location, isRemote },
      mode: 'manual',
    })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 })
  }
}
