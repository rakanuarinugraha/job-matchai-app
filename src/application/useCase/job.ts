import { CV } from '@/domain/entities/CV'
import { Job, JobSearchParams, MatchResult } from '@/domain/entities/Job'
import { AdzunaJobRepository } from '@/infrastructure/repositories/AdzunaJobRepository'

const jobRepo = new AdzunaJobRepository()

const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'Express', 'NestJS',
  'Vue', 'Angular', 'Tailwind', 'HTML', 'CSS', 'Sass', 'Redux', 'Zustand',
  'GraphQL', 'REST API', 'MongoDB', 'MySQL', 'PostgreSQL', 'Firebase', 'Supabase',
  'AWS', 'Docker', 'Kubernetes', 'Git', 'GitHub', 'GitLab', 'Figma', 'Jest',
  'Cypress', 'Playwright', 'Python', 'Java', 'PHP', 'Laravel', 'Go', 'Flutter'
]

const ROLE_HINTS = [
  {
    title: 'Frontend Developer',
    keywords: ['react', 'next.js', 'vue', 'angular', 'javascript', 'typescript', 'html', 'css', 'tailwind', 'figma'],
  },
  {
    title: 'Backend Developer',
    keywords: ['node.js', 'express', 'nestjs', 'laravel', 'php', 'java', 'go', 'rest api', 'graphql', 'postgresql'],
  },
  {
    title: 'Full Stack Developer',
    keywords: ['react', 'next.js', 'node.js', 'express', 'mongodb', 'postgresql', 'mysql', 'supabase'],
  },
  {
    title: 'Mobile Developer',
    keywords: ['flutter', 'react native', 'android', 'ios', 'mobile'],
  },
  {
    title: 'DevOps Engineer',
    keywords: ['aws', 'docker', 'kubernetes', 'ci/cd', 'terraform', 'linux'],
  },
  {
    title: 'Data Analyst',
    keywords: ['sql', 'python', 'tableau', 'power bi', 'analytics', 'excel'],
  },
  {
    title: 'UI UX Designer',
    keywords: ['figma', 'wireframe', 'prototype', 'ux', 'ui', 'design system'],
  },
  {
    title: 'QA Engineer',
    keywords: ['jest', 'cypress', 'playwright', 'qa', 'testing', 'automation'],
  },
]

function normalize(value: string) {
  return value.trim().toLowerCase()
}

function extractSkillsFromText(text: string) {
  const lower = text.toLowerCase()

  return KNOWN_SKILLS.filter((skill) => lower.includes(skill.toLowerCase()))
}

function getSeniorityHint(text: string) {
  const lower = text.toLowerCase()

  if (lower.includes('senior') || lower.includes('lead') || lower.includes('5+') || lower.includes('6+')) {
    return 'senior'
  }

  if (lower.includes('junior') || lower.includes('entry') || lower.includes('fresh graduate')) {
    return 'junior'
  }

  return 'mid'
}

function inferJobTitlesFromCV(cv: CV) {
  const haystack = `${cv.skills.join(' ')} ${cv.experience} ${cv.education} ${cv.rawText}`.toLowerCase()

  const detected = ROLE_HINTS
    .map((role) => ({
      title: role.title,
      score: role.keywords.reduce((count, keyword) => count + (haystack.includes(keyword) ? 1 : 0), 0),
    }))
    .filter((role) => role.score > 0)
    .sort((left, right) => right.score - left.score)
    .map((role) => role.title)

  return detected.length > 0 ? detected.slice(0, 2) : ['Software Engineer']
}

function calculateMatchScore(job: Job, cv: CV): MatchResult {
  const cvSkills = cv.skills.map(normalize)
  const requiredSkills = extractSkillsFromText(`${job.title} ${job.description}`)
  const matchedSkills = requiredSkills.filter((skill) => cvSkills.includes(normalize(skill)))
  const missingSkills = requiredSkills.filter((skill) => !cvSkills.includes(normalize(skill)))
  const requiredCount = requiredSkills.length || 1

  let score = Math.round((matchedSkills.length / requiredCount) * 100)

  const cvSeniority = getSeniorityHint(cv.experience)
  const jobSeniority = getSeniorityHint(`${job.title} ${job.description}`)

  if (cvSeniority === jobSeniority) {
    score += 10
  }

  const remoteFriendly = /remote|hybrid/i.test(job.location) || /remote/i.test(job.description)
  if (!remoteFriendly && score > 0) {
    score -= 5
  }

  score = Math.max(0, Math.min(100, score))

  return {
    job,
    matchScore: score,
    matchedSkills,
    missingSkills,
    skillGapSuggestions: missingSkills.slice(0, 3).map((skill) => `Pelajari ${skill} untuk meningkatkan score`),
  }
}

export async function searchJobsForCVUseCase(params: JobSearchParams, cv: CV) {
  const jobs = await jobRepo.searchJobs(params)
  const matches = jobs
    .map((job) => calculateMatchScore(job, cv))
    .sort((left, right) => right.matchScore - left.matchScore)

  return matches
}

export async function getRecommendedJobsForCVUseCase(cv: CV) {
  const inferredJobTitles = inferJobTitlesFromCV(cv)

  const allMatches = await Promise.all(
    inferredJobTitles.map((jobTitle) =>
      searchJobsForCVUseCase(
        {
          jobTitle,
          location: '',
          isRemote: true,
        },
        cv
      )
    )
  )

  const dedupedMatches = new Map<string, MatchResult>()

  for (const matches of allMatches) {
    for (const match of matches) {
      const existing = dedupedMatches.get(match.job.id)
      if (!existing || match.matchScore > existing.matchScore) {
        dedupedMatches.set(match.job.id, match)
      }
    }
  }

  return {
    criteria: {
      jobTitle: inferredJobTitles[0],
      location: '',
      isRemote: true,
    },
    inferredJobTitles,
    matches: [...dedupedMatches.values()]
      .sort((left, right) => right.matchScore - left.matchScore)
      .slice(0, 10),
  }
}
