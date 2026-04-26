export interface Job {
  id: string
  title: string
  company: string
  location: string
  description: string
  salary?: string
  jobUrl: string
  postedDate: string
}

export interface JobSearchParams {
  jobTitle: string
  location?: string
  isRemote?: boolean
}

export interface MatchResult {
  job: Job
  matchScore: number
  matchedSkills: string[]
  missingSkills: string[]
  skillGapSuggestions: string[]
}
