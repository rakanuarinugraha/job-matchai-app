import { redirect } from 'next/navigation'
import AppShell from '@/components/AppShell'
import JobSearchSection from '@/components/JobSearchSection'
import { getCVByUserIdUseCase } from '@/application/useCase/cv'
import { getCurrentUser } from '@/application/useCase/user'

type SearchParams = Promise<{
  jobTitle?: string
  location?: string
  isRemote?: string
}>

export default async function JobSearchPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const params = await searchParams
  const cv = await getCVByUserIdUseCase(user.id)
  const initialCriteria = {
    jobTitle: params.jobTitle ?? '',
    location: params.location ?? '',
    isRemote: params.isRemote === 'false' ? false : true,
  }

  return (
    <AppShell
      userName={user.fullName}
      activePath="/job-search"
      title="Job Search"
      description="Cari lowongan dengan target role, lokasi, dan preferensi remote yang kamu tentukan sendiri."
    >
      <JobSearchSection
        key={`${cv?.updatedAt ?? 'no-cv'}-${initialCriteria.jobTitle}-${initialCriteria.location}-${initialCriteria.isRemote}`}
        cv={cv}
        userEmail={user.email}
        mode="manual"
        initialCriteria={initialCriteria}
      />
    </AppShell>
  )
}
