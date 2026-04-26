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
    query.set('results_per_page', '10')
    query.set('what', params.jobTitle)
    query.set('sort_by', 'date')
    query.set('content-type', 'application/json')

    const normalizedLocation = params.location?.trim()
    if (normalizedLocation) {
      query.set('where', normalizedLocation)
    }

    if (params.isRemote) {
      query.set('what_or', 'remote work from home')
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

    return jobs.map((job) => ({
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
