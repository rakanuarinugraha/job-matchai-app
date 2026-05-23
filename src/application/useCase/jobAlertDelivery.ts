import { CV } from '@/domain/entities/CV'
import { JobAlert } from '@/domain/entities/JobAlert'
import { MatchResult } from '@/domain/entities/Job'
import { searchJobsForCVUseCase } from './job'

type GetJobAlertMatchesOptions = {
  onlyFresh?: boolean
  limit?: number
}

function isFreshMatch(match: MatchResult, alert: JobAlert) {
  if (!alert.lastSentAt) {
    return true
  }

  const postedAt = new Date(match.job.postedDate)
  const lastSentAt = new Date(alert.lastSentAt)

  if (Number.isNaN(postedAt.getTime()) || Number.isNaN(lastSentAt.getTime())) {
    return true
  }

  return postedAt.getTime() > lastSentAt.getTime()
}

export async function getJobAlertMatches(
  alert: JobAlert,
  cv: CV,
  options: GetJobAlertMatchesOptions = {}
) {
  const matches = await searchJobsForCVUseCase(
    {
      jobTitle: alert.jobTitle,
      location: alert.location,
      isRemote: alert.isRemote,
    },
    cv
  )

  return matches
    .filter((match) => match.matchScore >= alert.minMatchScore)
    .filter((match) => (options.onlyFresh ? isFreshMatch(match, alert) : true))
    .slice(0, options.limit ?? 5)
}
