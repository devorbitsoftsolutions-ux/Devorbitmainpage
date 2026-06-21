export interface FormSection {
  id: string
  title: string
  description: string | null
  displayOrder: number
  isActive: boolean
  questions: FormQuestion[]
  createdAt: string
  updatedAt: string
}

export interface FormQuestion {
  id: string
  sectionId: string
  questionText: string
  fieldName: string
  fieldType: FieldType
  placeholder: string | null
  helpText: string | null
  required: boolean
  isActive: boolean
  displayOrder: number
  options: string[] | null
  validationRules: ValidationRules | null
  createdAt: string
  updatedAt: string
}

export type FieldType = 'text' | 'textarea' | 'email' | 'tel' | 'number' | 'select' | 'multiselect' | 'checkbox' | 'radio' | 'file' | 'date' | 'url' | 'heading'

export interface ValidationRules {
  minLength?: number
  maxLength?: number
  pattern?: string
  min?: number
  max?: number
  maxFileSize?: number
  allowedTypes?: string[]
}

export interface Application {
  id: string
  applicantId: string | null
  candidateName: string | null
  email: string | null
  status: ApplicationStatus
  submittedAt: string | null
  answers: ApplicationAnswer[]
  adminNotes: AdminNote[]
  activityLogs: ActivityLog[]
  resumeUrl: string | null
  createdAt: string
  updatedAt: string
  _count?: { answers: number; adminNotes: number }
}

export type ApplicationStatus = 'PENDING' | 'REVIEWING' | 'ACCEPTED' | 'REJECTED'

export interface ApplicationAnswer {
  id: string
  applicationId: string
  questionId: string
  answer: string | null
  question?: FormQuestion
  createdAt: string
}

export interface AdminNote {
  id: string
  applicationId: string
  content: string
  createdBy: string | null
  createdAt: string
  updatedAt: string
}

export interface InternshipRole {
  id: string
  title: string
  isActive: boolean
  displayOrder: number
  createdAt: string
  updatedAt: string
}

export interface ActivityLog {
  id: string
  applicationId: string
  action: string
  description: string | null
  performedBy: string | null
  createdAt: string
}
