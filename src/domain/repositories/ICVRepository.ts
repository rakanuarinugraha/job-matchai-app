import { CV, ParsedCV } from '../entities/CV'

export interface ICVRepository {
  saveCV(userId: string, parsedCV: ParsedCV, fileName?: string): Promise<CV>
  getCVByUserId(userId: string): Promise<CV | null>
  updateCV(cvId: string, data: Partial<Pick<CV, 'skills'|'experience'|'education'>>): Promise<CV>
}
