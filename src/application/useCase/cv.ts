import { ParsedCV } from '@/domain/entities/CV'
import { SupabaseCVRepository } from '@/infrastructure/repositories/SupabaseCVRepository'

const cvRepo = new SupabaseCVRepository()
const DEFAULT_GEMINI_MODELS = ['gemini-2.0-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-flash']

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, ' ').trim()
}

function uniqueSkills(skills: string[]) {
  return [...new Set(skills.map((skill) => skill.trim()).filter(Boolean))]
}

function parseJSONFromModel(raw: string) {
  const cleaned = raw.replace(/```json|```/g, '').trim()
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/)

  if (!jsonMatch) {
    throw new Error('Respons AI tidak mengandung JSON valid')
  }

  return JSON.parse(jsonMatch[0]) as Partial<ParsedCV>
}

function getGeminiModelCandidates() {
  const configured = process.env.GEMINI_MODEL
  if (!configured) {
    return DEFAULT_GEMINI_MODELS
  }

  return [configured, ...DEFAULT_GEMINI_MODELS.filter((model) => model !== configured)]
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function parseCVWithGemini(fileBuffer: Uint8Array, mimeType: string): Promise<ParsedCV> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum diset')
  }
  const models = getGeminiModelCandidates()

  const prompt = `
Kamu adalah AI parser CV profesional.
Analisis file CV PDF yang diberikan dan balikan hanya JSON valid tanpa markdown.

Format JSON:
{
  "skills": ["string"],
  "experience": "ringkasan pengalaman kerja kandidat",
  "education": "ringkasan pendidikan kandidat",
  "rawText": "teks penting hasil pembacaan CV"
}

Aturan:
- Skills harus berupa array string yang rapi dan unik.
- Experience dan education harus ringkas tapi informatif.
- rawText berisi teks inti CV yang berhasil kamu baca.
- Jika ada informasi yang tidak ada, isi dengan string kosong atau array kosong.
`.trim()

  const base64File = Buffer.from(fileBuffer).toString('base64')
  let lastError = 'Gemini API error'

  for (const model of models) {
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inlineData: {
                      mimeType,
                      data: base64File,
                    }
                  }
                ]
              }
            ],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.2,
            }
          })
        }
      )

      const result = await res.json()

      if (res.ok) {
        const raw = result.candidates?.[0]?.content?.parts?.[0]?.text || ''
        const parsed = parseJSONFromModel(raw)

        return {
          skills: uniqueSkills(
            Array.isArray(parsed.skills) ? parsed.skills.map((skill) => String(skill)) : []
          ),
          experience: normalizeWhitespace(parsed.experience || ''),
          education: normalizeWhitespace(parsed.education || ''),
          rawText: normalizeWhitespace(parsed.rawText || ''),
          parsedData: {
            ...parsed,
            source: 'gemini-pdf',
            model,
          }
        }
      }

      lastError = result.error?.message || 'Gemini API error'
      const isBusy =
        res.status === 429 ||
        res.status === 503 ||
        /high demand|overloaded|unavailable|try again later/i.test(lastError)

      if (!isBusy) {
        break
      }

      await sleep(800 * attempt)
    }
  }

  throw new Error(lastError)
}

export async function uploadAndParseCVUseCase(
  userId: string,
  fileBuffer: Uint8Array,
  mimeType: string,
  fileName: string
) {
  try {
    const parsedCV = await parseCVWithGemini(fileBuffer, mimeType)
    const cv = await cvRepo.saveCV(userId, parsedCV, fileName)

    return { cv, error: null }
  } catch (err) {
    return { cv: null, error: (err as Error).message }
  }
}

export const getCVByUserIdUseCase = (userId: string) =>
  cvRepo.getCVByUserId(userId)

export async function updateCVUseCase(
  cvId: string,
  data: { skills?: string[], experience?: string, education?: string }
) {
  try {
    const cv = await cvRepo.updateCV(cvId, data)
    return { cv, error: null }
  } catch (err) {
    return { cv: null, error: (err as Error).message }
  }
}
