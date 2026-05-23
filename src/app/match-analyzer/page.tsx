import { redirect } from 'next/navigation'
import AppShell from '@/components/AppShell'
import JobSearchSection from '@/components/JobSearchSection'
import { getCVByUserIdUseCase } from '@/application/useCase/cv'
import { getRecommendedJobsForCVUseCase } from '@/application/useCase/job'
import { getCurrentUser } from '@/application/useCase/user'

export default async function MatchAnalyzerPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const cv = await getCVByUserIdUseCase(user.id)
  let recommendations = null
  let initialError: string | null = null

  if (cv) {
    try {
      recommendations = await getRecommendedJobsForCVUseCase(cv)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch data'
      initialError = /quota exceeded|rate limit|billing details/i.test(message)
        ? 'Maximum quota reached. Please try again shortly.'
        : 'Failed to fetch data. Try refreshing the page in a moment.'
    }
  }

  return (
    <AppShell
      userName={user.fullName}
      activePath="/match-analyzer"
      title="Match Analyzer"
      description="Auto match job for your CV from Adzuna"
    >
      <JobSearchSection
        key={cv?.updatedAt ?? 'no-cv'}
        cv={cv}
        userEmail={user.email}
        mode="auto"
        initialResults={recommendations?.matches ?? []}
        initialInferredRoles={recommendations?.inferredJobTitles ?? []}
        initialActiveCriteria={recommendations?.criteria ?? null}
        initialError={initialError}
      />
    </AppShell>
  )
}
