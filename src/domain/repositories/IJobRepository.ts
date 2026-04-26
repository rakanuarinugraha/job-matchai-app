import { Job, JobSearchParams } from '../entities/Job'

export interface IJobRepository {
  searchJobs(params: JobSearchParams): Promise<Job[]>
}
