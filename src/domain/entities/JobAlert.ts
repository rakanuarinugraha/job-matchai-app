export type JobAlertFrequency = 'daily' | 'weekly'

export interface JobAlert {
  id: string
  userId: string
  jobTitle: string
  location: string
  isRemote: boolean
  frequency: JobAlertFrequency
  email: string
  minMatchScore: number
  isActive: boolean
  lastSentAt: string | null
  createdAt: string
  updatedAt: string
}

export interface JobAlertInput {
  userId: string
  jobTitle: string
  location?: string
  isRemote?: boolean
  frequency: JobAlertFrequency
  email: string
  minMatchScore?: number
}

export interface JobAlertUpdateInput {
  jobTitle?: string
  location?: string
  isRemote?: boolean
  frequency?: JobAlertFrequency
  email?: string
  minMatchScore?: number
  isActive?: boolean
  lastSentAt?: string | null
}
