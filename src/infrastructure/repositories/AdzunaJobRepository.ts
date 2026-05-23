import { Job, JobSearchParams } from '@/domain/entities/Job'
import { IJobRepository } from '@/domain/repositories/IJobRepository'

type AdzunaJob = {
  id: string
  title: string
  description: string
  redirect_url: string
  created: string
  company?: { display_name?: string }
  location?: { display_name?: string; area?: string[] }
  contract_time?: string
  salary_min?: number
  salary_max?: number
}

type AdzunaResponse = {
  results?: AdzunaJob[]
  count?: number
}

function normalizeText(value: string) {
  return value.trim().toLowerCase()
}

function getRoleKeywords(jobTitle: string) {
  const genericTokens = new Set([
    'developer', 'engineer', 'specialist', 'manager', 'lead', 'senior', 'junior',
    'associate', 'staff', 'principal', 'intern', 'remote', 'hybrid', 'onsite',
  ])

  return normalizeText(jobTitle)
    .split(/[^a-z0-9+#.]+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 3 && !genericTokens.has(token))
}

function isRemoteFriendly(job: AdzunaJob) {
  return /remote|hybrid/i.test(job.location?.display_name || '') || /remote|hybrid/i.test(job.description || '')
}

export class AdzunaJobRepository implements IJobRepository {
  async searchJobs(params: JobSearchParams): Promise<Job[]> {
    const appId = process.env.ADZUNA_APP_ID
    const appKey = process.env.ADZUNA_APP_KEY
    const country = process.env.ADZUNA_COUNTRY

    if (
      !appId ||
      !appKey ||
      appId.includes('xxxx') ||
      appKey.includes('xxxx')
    ) {
      throw new Error('ADZUNA_APP_ID atau ADZUNA_APP_KEY belum diset')
    }

    const query = new URLSearchParams()
    query.set('app_id', appId)
    query.set('app_key', appKey)
    query.set('results_per_page', '20')
    query.set('what', params.jobTitle)
    query.set('sort_by', 'date')
    query.set('content-type', 'application/json')

    const normalizedLocation = params.location?.trim()
    if (normalizedLocation) {
      query.set('where', normalizedLocation)
    }

    const response = await fetch(
      `https://api.adzuna.com/v1/api/jobs/${country}/search/1?${query.toString()}`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        cache: 'no-store',
      }
    )

    if (!response.ok) {
      const errorText = await response.text()

      if (errorText.includes('nginx / 400')) {
        throw new Error('Request ke Adzuna ditolak (400). Coba ubah target role atau lokasi pencarian.')
      }

      throw new Error(errorText || 'Gagal mengambil data job dari Adzuna')
    }

    const payload = (await response.json()) as AdzunaResponse
    const jobs = payload.results || []
    const roleKeywords = getRoleKeywords(params.jobTitle)

    const filteredJobs =
      roleKeywords.length === 0
        ? jobs
        : jobs.filter((job) => {
            const haystack = normalizeText(`${job.title} ${job.description}`)
            return roleKeywords.some((keyword) => haystack.includes(keyword))
          })

    const finalJobs = (filteredJobs.length > 0 ? filteredJobs : jobs)
      .sort((left, right) => {
        if (!params.isRemote) {
          return 0
        }

        return Number(isRemoteFriendly(right)) - Number(isRemoteFriendly(left))
      })

    return finalJobs.map((job) => ({
      id: job.id,
      title: job.title,
      company: job.company?.display_name || 'Unknown company',
      location: job.location?.display_name || job.location?.area?.join(', ') || 'Unknown location',
      description: job.description,
      jobUrl: job.redirect_url,
      postedDate: job.created,
      salary:
        job.salary_min && job.salary_max
          ? `${Math.round(job.salary_min).toLocaleString('id-ID')} - ${Math.round(job.salary_max).toLocaleString('id-ID')}`
          : job.contract_time,
    }))
  }
}
