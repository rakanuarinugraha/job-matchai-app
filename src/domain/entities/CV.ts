export interface CV {
  id: string
  userId: string
  fileName?: string
  skills: string[]
  experience: string
  education: string
  rawText: string
  parsedData: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

export interface ParsedCV {
  skills: string[]
  experience: string
  education: string
  rawText: string
  parsedData: Record<string, unknown>
}
