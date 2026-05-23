import { CV } from '@/domain/entities/CV'
import { Job, JobSearchParams, MatchResult } from '@/domain/entities/Job'
import { AdzunaJobRepository } from '@/infrastructure/repositories/AdzunaJobRepository'

const jobRepo = new AdzunaJobRepository()
const DEFAULT_GEMINI_MODELS = ['gemini-2.0-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-flash']

type JobSearchStrategy = {
  roles?: string[]
  searchQueries?: string[]
}

type JobAnalysisResponse = {
  inferredRoles?: string[]
  matches?: Array<{
    jobId: string
    matchScore: number
    matchedSkills?: string[]
    missingSkills?: string[]
    skillGapSuggestions?: string[]
  }>
}

const ROLE_FALLBACKS = [
  {
    when: ['react', 'frontend', 'ui', 'javascript', 'typescript'],
    title: 'Frontend Developer',
  },
  {
    when: ['node', 'backend', 'api', 'express', 'nestjs'],
    title: 'Backend Developer',
  },
  {
    when: ['full stack', 'fullstack', 'supabase', 'mongodb', 'postgresql'],
    title: 'Full Stack Developer',
  },
  {
    when: ['qa', 'testing', 'playwright', 'cypress'],
    title: 'QA Engineer',
  },
]

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, ' ').trim()
}

function uniqueStrings(values: string[]) {
  return [...new Set(values.map((value) => normalizeWhitespace(value)).filter(Boolean))]
}

function normalizeSkill(value: string) {
  return normalizeWhitespace(value).toLowerCase()
}

function topCvKeywords(cv: CV) {
  return uniqueStrings(cv.skills).slice(0, 6)
}

function expandRoleCandidates(cv: CV, inferredJobTitles: string[], inferredQueries: string[] = []) {
  const haystack = normalizeWhitespace(`${cv.skills.join(' ')} ${cv.experience} ${cv.education} ${cv.rawText}`).toLowerCase()
  const derivedRoles = ROLE_FALLBACKS
    .filter((rule) => rule.when.some((keyword) => haystack.includes(keyword)))
    .map((rule) => rule.title)
  const topSkills = topCvKeywords(cv).slice(0, 4)
  const skillBasedQueries = topSkills.flatMap((skill) => [
    skill,
    `${skill} developer`,
  ])

  return uniqueStrings([
    ...inferredJobTitles,
    ...inferredQueries,
    ...derivedRoles,
    ...skillBasedQueries,
    'Software Engineer',
    'Developer',
  ]).slice(0, 5)
}

function extractBalancedJSON(text: string) {
  const startIndex = text.search(/[\[{]/)

  if (startIndex === -1) {
    return null
  }

  let depth = 0
  let inString = false
  let isEscaped = false

  for (let index = startIndex; index < text.length; index += 1) {
    const char = text[index]

    if (inString) {
      if (isEscaped) {
        isEscaped = false
        continue
      }

      if (char === '\\') {
        isEscaped = true
        continue
      }

      if (char === '"') {
        inString = false
      }

      continue
    }

    if (char === '"') {
      inString = true
      continue
    }

    if (char === '{' || char === '[') {
      depth += 1
    } else if (char === '}' || char === ']') {
      depth -= 1

      if (depth === 0) {
        return text.slice(startIndex, index + 1)
      }
    }
  }

  return null
}

function parseJSONFromModel<T>(raw: string) {
  const cleaned = raw.replace(/```json|```/g, '').trim()
  const jsonPayload = extractBalancedJSON(cleaned)

  if (!jsonPayload) {
    throw new Error('Respons AI tidak mengandung JSON valid')
  }

  try {
    return JSON.parse(jsonPayload) as T
  } catch {
    throw new Error(`Respons AI tidak bisa diparse sebagai JSON valid: ${jsonPayload.slice(0, 200)}`)
  }
}

function getGeminiModelCandidates() {
  const configured = process.env.GEMINI_JOB_MODEL || process.env.GEMINI_MODEL
  if (!configured) {
    return DEFAULT_GEMINI_MODELS
  }

  return [configured, ...DEFAULT_GEMINI_MODELS.filter((model) => model !== configured)]
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function callGeminiJSON<T>(prompt: string) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum diset')
  }

  const models = getGeminiModelCandidates()
  let lastError = 'Gemini API error'

  for (const model of models) {
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: prompt }],
              },
            ],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.2,
            },
          }),
        }
      )

      const result = await response.json()

      if (response.ok) {
        const raw = result.candidates?.[0]?.content?.parts?.[0]?.text || ''
        return parseJSONFromModel<T>(raw)
      }

      lastError = result.error?.message || 'Gemini API error'
      const isBusy =
        response.status === 429 ||
        response.status === 503 ||
        /high demand|overloaded|unavailable|try again later/i.test(lastError)

      if (!isBusy) {
        break
      }

      await sleep(800 * attempt)
    }
  }

  throw new Error(lastError)
}

async function inferJobSearchStrategyFromCV(cv: CV) {
  const prompt = `
Kamu adalah career coach AI.
Analisis data CV kandidat di bawah ini, lalu buat strategi pencarian job yang paling relevan.
Balikkan HANYA JSON object dengan format:
{
  "roles": ["Frontend Developer", "React Developer"],
  "searchQueries": ["Frontend Developer React", "React TypeScript Developer", "JavaScript Developer"]
}

Aturan:
- Gunakan job title yang umum dipakai di job board.
- roles maksimal 3 item.
- searchQueries maksimal 4 item.
- Buat searchQueries yang lebih kaya dari roles, misalnya gabungkan role + skill dominan kandidat.
- Jangan beri penjelasan.

CV:
${JSON.stringify({
    skills: cv.skills,
    experience: cv.experience,
    education: cv.education,
    rawText: cv.rawText,
  })}
`.trim()

  const strategy = await callGeminiJSON<JobSearchStrategy>(prompt)
  const roles = uniqueStrings(Array.isArray(strategy.roles) ? strategy.roles.map(String) : [])
  const searchQueries = uniqueStrings(Array.isArray(strategy.searchQueries) ? strategy.searchQueries.map(String) : [])

  return {
    roles: roles.length > 0 ? roles.slice(0, 3) : ['Software Engineer'],
    searchQueries,
  }
}

async function analyzeJobsAgainstCV(cv: CV, jobs: Job[], searchIntent?: string) {
  if (jobs.length === 0) {
    return [] as MatchResult[]
  }

  const canonicalCvSkills = uniqueStrings(cv.skills)

  const prompt = `
Kamu adalah AI job matching engine.
Tugasmu adalah menganalisis kecocokan CV kandidat dengan daftar lowongan kerja.
Balikkan HANYA JSON object dengan format:
{
  "matches": [
    {
      "jobId": "job-1",
      "matchScore": 88,
      "matchedSkills": ["React", "TypeScript"],
      "missingSkills": ["GraphQL"],
      "skillGapSuggestions": ["Pelajari GraphQL untuk meningkatkan peluang match"]
    }
  ]
}

Aturan:
- Nilai matchScore harus integer 0 sampai 100.
- Gunakan daftar skill CV kandidat sebagai sumber kebenaran utama.
- matchedSkills hanya boleh berisi skill yang BENAR-BENAR ada di CV kandidat dan juga diminta/relevan untuk job.
- missingSkills hanya boleh berisi skill yang dibutuhkan job tetapi TIDAK ADA di CV kandidat.
- matchedSkills dan missingSkills tidak boleh mengandung skill yang sama.
- Jangan pernah menaruh skill CV kandidat ke missingSkills.
- skillGapSuggestions maksimal 3 item, singkat, actionable, dan relevan.
- Hanya gunakan jobId yang ada di data jobs.
- Analisis harus mempertimbangkan skills, pengalaman, konteks role, dan seniority secara semantik.
- Jika ada target role pencarian, utamakan job yang benar-benar relevan dengan target role tersebut.
- Jika job tidak relevan dengan target role pencarian user, jangan beri score tinggi.
- Jangan menulis markdown atau penjelasan lain di luar JSON.

Target role / search intent:
${searchIntent || 'Auto match dari CV tanpa target role manual'}

CV:
${JSON.stringify({
    skills: canonicalCvSkills,
    experience: cv.experience,
    education: cv.education,
    rawText: cv.rawText,
  })}

Jobs:
${JSON.stringify(
    jobs.map((job) => ({
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location,
      description: job.description,
      salary: job.salary,
      postedDate: job.postedDate,
    }))
  )}
`.trim()

  const result = await callGeminiJSON<JobAnalysisResponse>(prompt)
  const cvSkillSet = new Set(canonicalCvSkills.map(normalizeSkill))
  const matchesById = new Map(
    (result.matches || []).map((match) => [
      String(match.jobId),
      (() => {
        const rawMatched = uniqueStrings(Array.isArray(match.matchedSkills) ? match.matchedSkills.map(String) : [])
        const matchedSkills = rawMatched.filter((skill) => cvSkillSet.has(normalizeSkill(skill)))
        const matchedSet = new Set(matchedSkills.map(normalizeSkill))
        const rawMissing = uniqueStrings(Array.isArray(match.missingSkills) ? match.missingSkills.map(String) : [])
        const missingSkills = rawMissing.filter((skill) => {
          const normalized = normalizeSkill(skill)
          return !cvSkillSet.has(normalized) && !matchedSet.has(normalized)
        })

        return {
          matchScore: Math.max(0, Math.min(100, Math.round(Number(match.matchScore) || 0))),
          matchedSkills,
          missingSkills,
          skillGapSuggestions: uniqueStrings(
            Array.isArray(match.skillGapSuggestions) ? match.skillGapSuggestions.map(String) : []
          )
            .filter((suggestion) => missingSkills.some((skill) => normalizeSkill(suggestion).includes(normalizeSkill(skill))))
            .slice(0, 3),
        }
      })(),
    ])
  )

  return jobs
    .map((job) => {
      const aiMatch = matchesById.get(job.id)

      return {
        job,
        matchScore: aiMatch?.matchScore ?? 0,
        matchedSkills: aiMatch?.matchedSkills ?? [],
        missingSkills: aiMatch?.missingSkills ?? [],
        skillGapSuggestions: aiMatch?.skillGapSuggestions ?? [],
      }
    })
    .sort((left, right) => right.matchScore - left.matchScore)
}

export async function searchJobsForCVUseCase(params: JobSearchParams, cv: CV) {
  const jobs = await jobRepo.searchJobs(params)
  return analyzeJobsAgainstCV(cv, jobs, params.jobTitle)
}

async function collectAutoMatchJobs(cv: CV, queries: string[]) {
  const dedupedJobs = new Map<string, Job>()

  for (const query of queries) {
    if (!query.trim()) {
      continue
    }

    const jobs = await jobRepo.searchJobs({
      jobTitle: query,
      location: '',
      isRemote: false,
    })

    for (const job of jobs) {
      if (!dedupedJobs.has(job.id)) {
        dedupedJobs.set(job.id, job)
      }
    }

    if (dedupedJobs.size >= 24) {
      break
    }
  }

  return [...dedupedJobs.values()].slice(0, 24)
}

export async function getRecommendedJobsForCVUseCase(cv: CV) {
  const strategy = await inferJobSearchStrategyFromCV(cv)
  const roleCandidates = expandRoleCandidates(cv, strategy.roles, strategy.searchQueries)
  const searchQueries = uniqueStrings([
    ...strategy.searchQueries,
    ...roleCandidates,
    ...topCvKeywords(cv).map((skill) => `${skill} developer`),
    ...topCvKeywords(cv),
    'Software Engineer',
    'Developer',
  ])
  const candidateJobs = await collectAutoMatchJobs(cv, searchQueries)
  const analyzedMatches = await analyzeJobsAgainstCV(cv, candidateJobs, roleCandidates[0] || searchQueries[0] || 'Software Engineer')

  return {
    criteria: {
      jobTitle: roleCandidates[0] || 'Software Engineer',
      location: '',
      isRemote: false,
    },
    inferredJobTitles: roleCandidates,
    matches: analyzedMatches
      .sort((left, right) => right.matchScore - left.matchScore)
      .slice(0, 10),
  }
}
