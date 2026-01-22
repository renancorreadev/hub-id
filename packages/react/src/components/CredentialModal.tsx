import { useState, useEffect, useCallback, useRef, type ChangeEvent } from 'react'
import { useCredential } from '../context/CredentialContext'
import { CredentialType, CredentialStatus, type VerificationStep } from '../types'
import { FacialCapture, type FacialCaptureResult, type FacialCaptureStatus } from './FacialCapture'
import { clsx } from 'clsx'

// =============================================================================
// Icons
// =============================================================================
const Icons = {
  Close: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Check: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M5 12l5 5L20 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Shield: () => (
    <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
      <path d="M16 3L4 8v7c0 7.5 5.1 14.5 12 16 6.9-1.5 12-8.5 12-16V8L16 3z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M11 16l3 3 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Wallet: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="6" width="20" height="14" rx="2" />
      <path d="M2 10h20" />
      <circle cx="16" cy="14" r="1.5" fill="currentColor" />
    </svg>
  ),
  User: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 4-6 8-6s8 2 8 6" strokeLinecap="round" />
    </svg>
  ),
  Key: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="8" cy="15" r="4" />
      <path d="M11.5 11.5L17 6m0 0l3 3m-3-3v3h3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Clock: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Globe: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3c-4 4-4 14 0 18m0-18c4 4 4 14 0 18M3 12h18" />
    </svg>
  ),
  Copy: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" />
    </svg>
  ),
  ExternalLink: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  ArrowRight: () => (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 10h12m-4-4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  ArrowLeft: () => (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M16 10H4m4 4l-4-4 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  AlertCircle: () => (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="10" cy="10" r="8" />
      <path d="M10 6v4m0 3v1" strokeLinecap="round" />
    </svg>
  ),
  Verified: () => (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      <circle cx="24" cy="24" r="20" fill="currentColor" fillOpacity="0.15" />
      <path d="M15 24l6 6 12-12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Fingerprint: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 2C8.13 2 5 5.13 5 9v6c0 3.87 3.13 7 7 7s7-3.13 7-7V9c0-3.87-3.13-7-7-7z" />
      <path d="M12 6c-1.66 0-3 1.34-3 3v6c0 1.66 1.34 3 3 3s3-1.34 3-3V9c0-1.66-1.34-3-3-3z" />
      <path d="M12 10v5" strokeLinecap="round" />
    </svg>
  ),
  Building: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="4" y="3" width="16" height="18" rx="1" />
      <path d="M9 7h2m4 0h-2m-2 4h2m4 0h-2m-2 4h2m4 0h-2M9 21v-4h6v4" />
    </svg>
  ),
  Mail: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M22 6l-10 7L2 6" />
    </svg>
  ),
  IdCard: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <circle cx="8" cy="12" r="2" />
      <path d="M14 10h4m-4 4h4" strokeLinecap="round" />
    </svg>
  ),
  Camera: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2v11z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  ),
  Face: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <path d="M8 14s1.5 2 4 2 4-2 4-2" strokeLinecap="round" />
      <circle cx="9" cy="9" r="1" fill="currentColor" />
      <circle cx="15" cy="9" r="1" fill="currentColor" />
    </svg>
  ),
  Upload: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  FileText: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" />
      <path d="M14 2v6h6M16 13H8m8 4H8m2-8H8" strokeLinecap="round" />
    </svg>
  ),
  ChevronRight: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
}

// =============================================================================
// Types & Config
// =============================================================================

// Verification methods available
type VerificationMethod = 'email' | 'cpf' | 'cnpj' | 'document' | 'facial'

interface CredentialTypeConfig {
  type: CredentialType
  label: string
  description: string
  icon: React.FC
  requiredMethods: VerificationMethod[]
  optionalMethods: VerificationMethod[]
  estimatedTime: string
}

// Credential types configuration
const CREDENTIAL_CONFIGS: CredentialTypeConfig[] = [
  {
    type: CredentialType.KycBasic,
    label: 'KYC Basic',
    description: 'Email verification for basic identity confirmation',
    icon: Icons.Mail,
    requiredMethods: ['email'],
    optionalMethods: [],
    estimatedTime: '~2 min',
  },
  {
    type: CredentialType.KycFull,
    label: 'KYC Full',
    description: 'Complete identity verification with document and facial recognition',
    icon: Icons.IdCard,
    requiredMethods: ['email', 'document', 'facial'],
    optionalMethods: [],
    estimatedTime: '~5 min',
  },
  {
    type: CredentialType.BrazilianCpf,
    label: 'CPF (Brazil)',
    description: 'Brazilian individual taxpayer identification',
    icon: Icons.User,
    requiredMethods: ['cpf'],
    optionalMethods: ['document', 'facial'],
    estimatedTime: '~3 min',
  },
  {
    type: CredentialType.BrazilianCnpj,
    label: 'CNPJ (Brazil)',
    description: 'Brazilian company taxpayer identification',
    icon: Icons.Building,
    requiredMethods: ['cnpj'],
    optionalMethods: ['document'],
    estimatedTime: '~3 min',
  },
  {
    type: CredentialType.AccreditedInvestor,
    label: 'Accredited Investor',
    description: 'SEC-compliant accredited investor verification',
    icon: Icons.Key,
    requiredMethods: ['email', 'document'],
    optionalMethods: ['facial'],
    estimatedTime: '~10 min',
  },
  {
    type: CredentialType.QualifiedPurchaser,
    label: 'Qualified Purchaser',
    description: 'Institutional qualified purchaser verification',
    icon: Icons.Building,
    requiredMethods: ['email', 'document'],
    optionalMethods: [],
    estimatedTime: '~15 min',
  },
]

// Verification method configurations
const VERIFICATION_METHODS: Record<VerificationMethod, { label: string; icon: React.FC; description: string }> = {
  email: {
    label: 'Email Verification',
    icon: Icons.Mail,
    description: 'Verify your email address with a confirmation code',
  },
  cpf: {
    label: 'CPF Validation',
    icon: Icons.User,
    description: 'Enter your Brazilian CPF number for validation',
  },
  cnpj: {
    label: 'CNPJ Validation',
    icon: Icons.Building,
    description: 'Enter your Brazilian CNPJ number for validation',
  },
  document: {
    label: 'Document Upload',
    icon: Icons.FileText,
    description: 'Upload a government-issued ID document',
  },
  facial: {
    label: 'Facial Recognition',
    icon: Icons.Face,
    description: '3D facial biometric verification for enhanced security',
  },
}

// Step configuration for progress
const STEPS: { id: VerificationStep; title: string; icon: React.FC }[] = [
  { id: 'connect', title: 'Connect', icon: Icons.Wallet },
  { id: 'identity', title: 'Verify', icon: Icons.User },
  { id: 'issuing', title: 'Issue', icon: Icons.Shield },
]

// =============================================================================
// Sub-components
// =============================================================================

// Credential Type Selector
interface TypeSelectorProps {
  selectedType: CredentialType | null
  onSelect: (type: CredentialType) => void
  allowedTypes?: CredentialType[]
}

function CredentialTypeSelector({ selectedType, onSelect, allowedTypes }: TypeSelectorProps) {
  const configs = allowedTypes
    ? CREDENTIAL_CONFIGS.filter(c => allowedTypes.includes(c.type))
    : CREDENTIAL_CONFIGS

  return (
    <div className="cid-type-selector">
      <div className="cid-form-header">
        <h3>Select Credential Type</h3>
        <p className="cid-text-muted">Choose the type of verification you need</p>
      </div>
      <div className="cid-type-grid">
        {configs.map((config) => {
          const Icon = config.icon
          const isSelected = selectedType === config.type
          return (
            <button
              key={config.type}
              className={clsx('cid-type-card', { 'cid-type-card--selected': isSelected })}
              onClick={() => onSelect(config.type)}
            >
              <div className="cid-type-card-icon">
                <Icon />
              </div>
              <div className="cid-type-card-content">
                <span className="cid-type-card-label">{config.label}</span>
                <span className="cid-type-card-desc">{config.description}</span>
              </div>
              <div className="cid-type-card-meta">
                <span className="cid-type-card-time">
                  <Icons.Clock />
                  {config.estimatedTime}
                </span>
                {isSelected && (
                  <span className="cid-type-card-check">
                    <Icons.Check />
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// Email Verification Step
interface EmailStepProps {
  email: string
  onEmailChange: (email: string) => void
  onSubmit: () => void
  isSubmitting: boolean
  error: string | null
  codeSent: boolean
  verificationCode: string
  onCodeChange: (code: string) => void
  onVerifyCode: () => void
  onResendCode: () => void
}

function EmailVerificationStep({
  email,
  onEmailChange,
  onSubmit,
  isSubmitting,
  error,
  codeSent,
  verificationCode,
  onCodeChange,
  onVerifyCode,
  onResendCode,
}: EmailStepProps) {
  if (!codeSent) {
    return (
      <div className="cid-verification-step">
        <div className="cid-step-header">
          <div className="cid-step-icon"><Icons.Mail /></div>
          <div>
            <h4>Email Verification</h4>
            <p className="cid-text-muted">We'll send a verification code to your email</p>
          </div>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="cid-form">
          <div className="cid-input-group">
            <label htmlFor="cid-email">Email Address</label>
            <input
              id="cid-email"
              type="email"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
          </div>
          {error && <div className="cid-error-text">{error}</div>}
          <button
            type="submit"
            className="cid-btn cid-btn--primary cid-btn--full"
            disabled={isSubmitting || !email.trim()}
          >
            {isSubmitting ? <><span className="cid-btn-spinner" /> Sending...</> : <>Send Code <Icons.ArrowRight /></>}
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="cid-verification-step">
      <div className="cid-step-header">
        <div className="cid-step-icon cid-step-icon--success"><Icons.Check /></div>
        <div>
          <h4>Enter Verification Code</h4>
          <p className="cid-text-muted">Code sent to <strong>{email}</strong></p>
        </div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); onVerifyCode(); }} className="cid-form">
        <div className="cid-input-group">
          <label htmlFor="cid-code">6-Digit Code</label>
          <input
            id="cid-code"
            type="text"
            value={verificationCode}
            onChange={(e) => onCodeChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            maxLength={6}
            className="cid-input--code"
            autoComplete="one-time-code"
          />
        </div>
        {error && <div className="cid-error-text">{error}</div>}
        <button
          type="submit"
          className="cid-btn cid-btn--primary cid-btn--full"
          disabled={isSubmitting || verificationCode.length !== 6}
        >
          {isSubmitting ? <><span className="cid-btn-spinner" /> Verifying...</> : <>Verify Code <Icons.ArrowRight /></>}
        </button>
        <button type="button" className="cid-btn cid-btn--ghost cid-btn--full" onClick={onResendCode}>
          Resend Code
        </button>
      </form>
    </div>
  )
}

// CPF/CNPJ Input Step
interface TaxIdStepProps {
  type: 'cpf' | 'cnpj'
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  isSubmitting: boolean
  error: string | null
}

function TaxIdVerificationStep({ type, value, onChange, onSubmit, isSubmitting, error }: TaxIdStepProps) {
  const isCPF = type === 'cpf'
  const label = isCPF ? 'CPF' : 'CNPJ'
  const placeholder = isCPF ? '000.000.000-00' : '00.000.000/0000-00'
  const maxLength = isCPF ? 14 : 18

  const formatValue = (val: string) => {
    const digits = val.replace(/\D/g, '')
    if (isCPF) {
      return digits
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
    } else {
      return digits
        .replace(/(\d{2})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1/$2')
        .replace(/(\d{4})(\d{1,2})$/, '$1-$2')
    }
  }

  return (
    <div className="cid-verification-step">
      <div className="cid-step-header">
        <div className="cid-step-icon">{isCPF ? <Icons.User /> : <Icons.Building />}</div>
        <div>
          <h4>{label} Verification</h4>
          <p className="cid-text-muted">Enter your Brazilian {label} number</p>
        </div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="cid-form">
        <div className="cid-input-group">
          <label htmlFor={`cid-${type}`}>{label} Number</label>
          <input
            id={`cid-${type}`}
            type="text"
            value={formatValue(value)}
            onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
            placeholder={placeholder}
            maxLength={maxLength}
          />
        </div>
        {error && <div className="cid-error-text">{error}</div>}
        <button
          type="submit"
          className="cid-btn cid-btn--primary cid-btn--full"
          disabled={isSubmitting || value.length < (isCPF ? 11 : 14)}
        >
          {isSubmitting ? <><span className="cid-btn-spinner" /> Validating...</> : <>Validate {label} <Icons.ArrowRight /></>}
        </button>
      </form>
    </div>
  )
}

// Document Upload Step
interface DocumentStepProps {
  onFileSelect: (file: File) => void
  selectedFile: File | null
  onSubmit: () => void
  isSubmitting: boolean
  error: string | null
}

function DocumentUploadStep({ onFileSelect, selectedFile, onSubmit, isSubmitting, error }: DocumentStepProps) {
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onFileSelect(file)
  }

  return (
    <div className="cid-verification-step">
      <div className="cid-step-header">
        <div className="cid-step-icon"><Icons.FileText /></div>
        <div>
          <h4>Document Upload</h4>
          <p className="cid-text-muted">Upload a government-issued ID document</p>
        </div>
      </div>
      <div className="cid-form">
        <div className="cid-upload-area">
          <input
            type="file"
            id="cid-document"
            accept="image/*,.pdf"
            onChange={handleFileChange}
            className="cid-upload-input"
          />
          <label htmlFor="cid-document" className="cid-upload-label">
            {selectedFile ? (
              <>
                <Icons.FileText />
                <span className="cid-upload-filename">{selectedFile.name}</span>
                <span className="cid-upload-size">{(selectedFile.size / 1024).toFixed(1)} KB</span>
              </>
            ) : (
              <>
                <Icons.Upload />
                <span>Click to upload or drag and drop</span>
                <span className="cid-upload-hint">PDF, JPG, PNG up to 10MB</span>
              </>
            )}
          </label>
        </div>
        <div className="cid-document-types">
          <span className="cid-document-type">
            <Icons.IdCard /> ID Card
          </span>
          <span className="cid-document-type">
            <Icons.FileText /> Passport
          </span>
          <span className="cid-document-type">
            <Icons.FileText /> Driver's License
          </span>
        </div>
        {error && <div className="cid-error-text">{error}</div>}
        <button
          type="button"
          className="cid-btn cid-btn--primary cid-btn--full"
          disabled={isSubmitting || !selectedFile}
          onClick={onSubmit}
        >
          {isSubmitting ? <><span className="cid-btn-spinner" /> Uploading...</> : <>Upload Document <Icons.ArrowRight /></>}
        </button>
      </div>
    </div>
  )
}

// Facial Recognition Step - Now uses real webcam capture
interface FacialStepProps {
  onCapture: (result: FacialCaptureResult) => void
  onError: (error: string) => void
  onStatusChange?: (status: FacialCaptureStatus) => void
  isCompleted: boolean
  error: string | null
}

function FacialRecognitionStep({ onCapture, onError, onStatusChange, isCompleted, error }: FacialStepProps) {
  return (
    <div className="cid-verification-step">
      <div className="cid-step-header">
        <div className="cid-step-icon"><Icons.Face /></div>
        <div>
          <h4>Facial Verification</h4>
          <p className="cid-text-muted">Capture your face for identity verification</p>
        </div>
      </div>
      <div className="cid-form">
        {isCompleted ? (
          <div className="cid-facial-completed-state">
            <div className="cid-facial-success-icon">
              <Icons.Check />
            </div>
            <p>Facial verification completed successfully</p>
            <div className="cid-success-badge">
              <Icons.Check /> Verification Successful
            </div>
          </div>
        ) : (
          <FacialCapture
            onCapture={onCapture}
            onError={onError}
            onStatusChange={onStatusChange}
            autoStart={true}
            captureDelay={3000}
            showGuide={true}
          />
        )}
        {error && <div className="cid-error-text">{error}</div>}
      </div>
    </div>
  )
}

// Verification Progress Component
interface VerificationProgressProps {
  methods: VerificationMethod[]
  completedMethods: VerificationMethod[]
  currentMethod: VerificationMethod | null
}

function VerificationProgress({ methods, completedMethods, currentMethod }: VerificationProgressProps) {
  return (
    <div className="cid-verification-progress">
      {methods.map((method, index) => {
        const config = VERIFICATION_METHODS[method]
        const isCompleted = completedMethods.includes(method)
        const isCurrent = currentMethod === method
        const Icon = config.icon

        return (
          <div
            key={method}
            className={clsx('cid-progress-item', {
              'cid-progress-item--completed': isCompleted,
              'cid-progress-item--current': isCurrent,
            })}
          >
            <div className="cid-progress-icon">
              {isCompleted ? <Icons.Check /> : <Icon />}
            </div>
            <span className="cid-progress-label">{config.label}</span>
            {index < methods.length - 1 && <div className="cid-progress-line" />}
          </div>
        )
      })}
    </div>
  )
}

// =============================================================================
// Main Modal Component
// =============================================================================

// Modal modes
type ModalMode = 'view' | 'create' | 'refresh'

export function CredentialModal() {
  const {
    state,
    config,
    wallet,
    closeModal,
    isModalOpen,
    startKYCSession,
    submitVerificationCode,
    setStep,
    getCredentialDID,
    fetchCredential,
    fetchCredentialWithVC,
  } = useCredential()

  // Extract wallet properties
  const publicKey = wallet?.publicKey
  const connected = wallet?.connected ?? false
  const connecting = wallet?.connecting ?? false
  const walletInfo = wallet?.wallet

  // Modal mode - view existing or create new
  const [modalMode, setModalMode] = useState<ModalMode>('view')

  // Local state
  const [selectedCredentialType, setSelectedCredentialType] = useState<CredentialType | null>(
    config.requiredCredentialType || null
  )
  const [currentMethod, setCurrentMethod] = useState<VerificationMethod | null>(null)
  const [completedMethods, setCompletedMethods] = useState<VerificationMethod[]>([])

  // Form states
  const [email, setEmail] = useState('')
  const [emailCodeSent, setEmailCodeSent] = useState(false)
  const [verificationCode, setVerificationCode] = useState('')
  const [cpf, setCpf] = useState('')
  const [cnpj, setCnpj] = useState('')
  const [documentFile, setDocumentFile] = useState<File | null>(null)
  const [facialStatus, setFacialStatus] = useState<FacialCaptureStatus>('idle')
  const [facialData, setFacialData] = useState<FacialCaptureResult | null>(null)
  const [kycSessionId, setKycSessionId] = useState<string | null>(null)

  // UI states
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'overview' | 'onchain' | 'vc'>('overview')

  // Get current credential config
  const credentialConfig = selectedCredentialType
    ? CREDENTIAL_CONFIGS.find(c => c.type === selectedCredentialType)
    : null

  // Get all required methods for selected type
  const requiredMethods = credentialConfig?.requiredMethods || []

  // Theme
  const theme = config.theme === 'auto'
    ? (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : (config.theme || 'dark')

  // Animation
  useEffect(() => {
    if (isModalOpen) {
      requestAnimationFrame(() => setIsVisible(true))
    } else {
      setIsVisible(false)
    }
  }, [isModalOpen])

  // Reset on open - only runs when modal opens
  useEffect(() => {
    if (isModalOpen) {
      setEmail('')
      setEmailCodeSent(false)
      setVerificationCode('')
      setCpf('')
      setCnpj('')
      setDocumentFile(null)
      setFacialStatus('idle')
      setFacialData(null)
      setKycSessionId(null)
      setLocalError(null)
      setCompletedMethods([])
      setCurrentMethod(null)
      setActiveTab('overview')

      // Only fetch if we don't have a credential yet and not already loading
      // The context auto-fetches on wallet connect, so this is just a fallback
      if (publicKey && !state.credential && !state.loading) {
        fetchCredential()
      }
    }
  }, [isModalOpen, publicKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // Update modal mode when credential state changes (separate effect to avoid loop)
  useEffect(() => {
    if (isModalOpen) {
      if (state.credential) {
        setModalMode('view')
      } else if (!state.loading) {
        setModalMode('create')
      }
    }
  }, [isModalOpen, state.credential, state.loading])

  // Auto-set first method when credential type is selected
  useEffect(() => {
    if (selectedCredentialType && requiredMethods.length > 0 && !currentMethod) {
      setCurrentMethod(requiredMethods[0])
    }
  }, [selectedCredentialType, requiredMethods, currentMethod])

  if (!isModalOpen) return null

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) closeModal()
  }

  const copyToClipboard = async (text: string, field: string) => {
    await navigator.clipboard.writeText(text)
    setCopiedField(field)
    setTimeout(() => setCopiedField(null), 2000)
  }

  const truncateAddress = (addr: string, chars = 6) =>
    `${addr.slice(0, chars)}...${addr.slice(-chars)}`

  const getCurrentStepIndex = () => {
    if (state.currentStep === 'success') return 3
    if (state.currentStep === 'issuing' || state.currentStep === 'processing') return 2
    if (state.currentStep === 'identity') return 1
    return 0
  }

  // Advance to next method - stored in ref to avoid dependency issues
  const advanceToNextMethodRef = useRef<() => void>(() => {})
  advanceToNextMethodRef.current = () => {
    if (!currentMethod) return

    setCompletedMethods(prev => [...prev, currentMethod])

    const currentIndex = requiredMethods.indexOf(currentMethod)
    if (currentIndex < requiredMethods.length - 1) {
      setCurrentMethod(requiredMethods[currentIndex + 1])
    } else {
      // All required methods completed
      setCurrentMethod(null)
      handleFinalSubmit()
    }
  }

  const advanceToNextMethod = useCallback(() => {
    advanceToNextMethodRef.current()
  }, [])

  // Handle email submission
  const handleEmailSubmit = async () => {
    setIsSubmitting(true)
    setLocalError(null)
    try {
      await startKYCSession(email)
      setEmailCodeSent(true)
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Failed to send verification code')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle email code verification
  const handleEmailCodeVerify = async () => {
    setIsSubmitting(true)
    setLocalError(null)
    try {
      await submitVerificationCode(verificationCode)
      advanceToNextMethod()
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Invalid verification code')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle CPF/CNPJ submission
  const handleTaxIdSubmit = async () => {
    setIsSubmitting(true)
    setLocalError(null)
    try {
      // TODO: Implement actual CPF/CNPJ validation API call
      await new Promise(resolve => setTimeout(resolve, 1500))
      advanceToNextMethod()
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Validation failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle document upload
  const handleDocumentSubmit = async () => {
    setIsSubmitting(true)
    setLocalError(null)
    try {
      // TODO: Implement actual document upload API call
      await new Promise(resolve => setTimeout(resolve, 2000))
      advanceToNextMethod()
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle facial capture result from FacialCapture component
  const handleFacialCapture = useCallback(async (result: FacialCaptureResult) => {
    setFacialData(result)
    setLocalError(null)

    try {
      // If we have a session, upload facial data to API
      if (kycSessionId && config.apiEndpoint) {
        const response = await fetch(`${config.apiEndpoint}/api/kyc/session/${kycSessionId}/facial`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageData: result.imageData,
            timestamp: result.timestamp,
            deviceInfo: result.deviceInfo,
          }),
        })

        if (!response.ok) {
          const err = await response.json()
          throw new Error(err.error || 'Facial verification failed')
        }

        const facialResult = await response.json()
        if (!facialResult.facialVerification?.valid) {
          throw new Error(facialResult.facialVerification?.message || 'Facial verification failed')
        }
      }

      // Advance to next step
      setFacialStatus('completed')
      advanceToNextMethod()
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Facial verification failed')
      setFacialStatus('error')
    }
  }, [kycSessionId, config.apiEndpoint, advanceToNextMethod])

  // Handle facial capture error
  const handleFacialError = useCallback((error: string) => {
    setLocalError(error)
    setFacialStatus('error')
  }, [])

  // Handle facial status change
  const handleFacialStatusChange = useCallback((status: FacialCaptureStatus) => {
    setFacialStatus(status)
  }, [])

  // Handle final submission - Issue credential via KYC session flow
  const handleFinalSubmit = async () => {
    if (!publicKey || !selectedCredentialType) {
      setLocalError('Wallet not connected or credential type not selected')
      return
    }

    setIsSubmitting(true)
    setLocalError(null)

    try {
      if (!config.apiEndpoint) {
        throw new Error('API endpoint not configured')
      }

      // Map credential type to API format
      const credentialTypeMap: Record<CredentialType, string> = {
        [CredentialType.KycBasic]: 'kycBasic',
        [CredentialType.KycFull]: 'kycFull',
        [CredentialType.AccreditedInvestor]: 'accreditedInvestor',
        [CredentialType.QualifiedPurchaser]: 'qualifiedPurchaser',
        [CredentialType.BrazilianCpf]: 'brazilianCpf',
        [CredentialType.BrazilianCnpj]: 'brazilianCnpj',
      }

      const credentialType = credentialTypeMap[selectedCredentialType]

      // Step 1: Create KYC session
      const createResponse = await fetch(`${config.apiEndpoint}/api/kyc/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          walletAddress: publicKey.toBase58(),
          credentialType,
        }),
      })

      if (!createResponse.ok) {
        const err = await createResponse.json()
        throw new Error(err.error || 'Failed to create KYC session')
      }

      const session = await createResponse.json()
      const sessionId = session.sessionId
      setKycSessionId(sessionId) // Store session ID for facial upload

      // Step 2: Update session with KYC data
      const sessionData: Record<string, unknown> = {
        fullName: email ? email.split('@')[0] : 'User', // Fallback name
      }

      // Add specific data based on credential type
      if (cpf) {
        sessionData.cpf = cpf.replace(/\D/g, '')
        sessionData.fullName = sessionData.fullName || 'CPF User'
      }
      if (cnpj) {
        sessionData.cnpj = cnpj.replace(/\D/g, '')
      }
      if (email) {
        sessionData.email = email
      }

      // For basic KYC, add minimal required fields
      if (credentialType === 'kycBasic') {
        sessionData.dateOfBirth = '1990-01-01' // Placeholder
        sessionData.country = 'BR'
      }

      const updateResponse = await fetch(`${config.apiEndpoint}/api/kyc/session/${sessionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sessionData),
      })

      if (!updateResponse.ok) {
        const err = await updateResponse.json()
        throw new Error(err.error || 'Failed to update KYC session')
      }

      // Step 3: Submit for verification and credential issuance
      const submitResponse = await fetch(`${config.apiEndpoint}/api/kyc/session/${sessionId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })

      const result = await submitResponse.json()

      if (!submitResponse.ok || !result.verificationResult?.passed) {
        throw new Error(result.error || result.verificationResult?.reason || 'Verification failed')
      }

      console.log('Credential issued:', result)

      // Extract VC data from API response
      const vcData = {
        verifiableCredential: result.verificationResult?.verifiableCredential,
        didDocument: result.verificationResult?.didDocument,
        credentialPDA: result.verificationResult?.credentialPDA,
        signature: result.verificationResult?.credentialSignature,
      }

      // Refresh credential from blockchain WITH the VC data
      await fetchCredentialWithVC(vcData)
      setStep('success')
    } catch (err) {
      console.error('Issue credential error:', err)
      setLocalError(err instanceof Error ? err.message : 'Failed to issue credential on-chain')
    } finally {
      setIsSubmitting(false)
    }
  }

  const error = localError || state.error
  const did = getCredentialDID()

  // Determine what to show in the content area
  const renderContent = () => {
    // Loading state
    if (state.loading) {
      return (
        <div className="cid-content-center cid-fade-in">
          <div className="cid-spinner-container">
            <div className="cid-spinner" />
            <div className="cid-spinner-glow" />
          </div>
          <h3>
            {state.currentStep === 'checking' && 'Checking credentials...'}
            {state.currentStep === 'issuing' && 'Issuing credential on-chain...'}
            {state.currentStep === 'processing' && 'Processing verification...'}
            {!['checking', 'issuing', 'processing'].includes(state.currentStep) && 'Loading...'}
          </h3>
          <p className="cid-text-muted">This may take a few seconds</p>
        </div>
      )
    }

    // View existing credential mode
    if ((state.isVerified && state.credential) || (modalMode === 'view' && state.credential)) {
      const credType = CREDENTIAL_CONFIGS.find(c => c.type === state.credential?.credentialType as CredentialType)
      const credential = state.credential!

      const formatDate = (timestamp: number) => {
        return new Date(timestamp * 1000).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      }

      const getStatusInfo = () => {
        const status = credential.status
        if (status === CredentialStatus.Active) return { label: 'Active', className: 'cid-badge--success' }
        if (status === CredentialStatus.Expired) return { label: 'Expired', className: 'cid-badge--warning' }
        if (status === CredentialStatus.Revoked) return { label: 'Revoked', className: 'cid-badge--error' }
        if (status === CredentialStatus.Suspended) return { label: 'Suspended', className: 'cid-badge--warning' }
        return { label: 'Unknown', className: '' }
      }

      const statusInfo = getStatusInfo()

      return (
        <div className="cid-view-credential cid-fade-in">
          {/* Header */}
          <div className="cid-view-header">
            <div className="cid-view-icon">
              <Icons.Verified />
            </div>
            <div className="cid-view-title">
              <h3>{credType?.label || 'Credential'}</h3>
              <span className={clsx('cid-badge', statusInfo.className)}>
                <span className="cid-status-dot cid-status-dot--active" />
                {statusInfo.label}
              </span>
            </div>
          </div>

          {/* Tabs */}
          <div className="cid-view-tabs">
            <button
              className={clsx('cid-view-tab', activeTab === 'overview' && 'cid-view-tab--active')}
              onClick={() => setActiveTab('overview')}
            >
              Overview
            </button>
            <button
              className={clsx('cid-view-tab', activeTab === 'onchain' && 'cid-view-tab--active')}
              onClick={() => setActiveTab('onchain')}
            >
              On-Chain
            </button>
            <button
              className={clsx('cid-view-tab', activeTab === 'vc' && 'cid-view-tab--active')}
              onClick={() => setActiveTab('vc')}
            >
              W3C VC
            </button>
          </div>

          {/* Tab Content */}
          <div className="cid-view-content">
            {activeTab === 'overview' && (
              <div className="cid-view-overview">
                <div className="cid-credential-row">
                  <span className="cid-credential-label">DID</span>
                  <button
                    className="cid-credential-value cid-credential-value--copy"
                    onClick={() => copyToClipboard(credential.did, 'credential-did')}
                  >
                    {truncateAddress(credential.did, 12)}
                    {copiedField === 'credential-did' ? <Icons.Check /> : <Icons.Copy />}
                  </button>
                </div>
                <div className="cid-credential-row">
                  <span className="cid-credential-label">Issued</span>
                  <span className="cid-credential-value">
                    <Icons.Clock />
                    {formatDate(credential.issuedAt.toNumber())}
                  </span>
                </div>
                <div className="cid-credential-row">
                  <span className="cid-credential-label">Expires</span>
                  <span className="cid-credential-value">
                    <Icons.Clock />
                    {formatDate(credential.expiresAt.toNumber())}
                  </span>
                </div>
                <div className="cid-credential-row">
                  <span className="cid-credential-label">Version</span>
                  <span className="cid-credential-value">v{credential.version}</span>
                </div>
              </div>
            )}

            {activeTab === 'onchain' && (
              <div className="cid-view-onchain">
                <div className="cid-credential-row">
                  <span className="cid-credential-label">Holder</span>
                  <button
                    className="cid-credential-value cid-credential-value--copy"
                    onClick={() => copyToClipboard(credential.holder.toBase58(), 'holder')}
                  >
                    {truncateAddress(credential.holder.toBase58(), 8)}
                    {copiedField === 'holder' ? <Icons.Check /> : <Icons.Copy />}
                  </button>
                </div>
                <div className="cid-credential-row">
                  <span className="cid-credential-label">Issuer</span>
                  <button
                    className="cid-credential-value cid-credential-value--copy"
                    onClick={() => copyToClipboard(credential.issuer.toBase58(), 'issuer')}
                  >
                    {truncateAddress(credential.issuer.toBase58(), 8)}
                    {copiedField === 'issuer' ? <Icons.Check /> : <Icons.Copy />}
                  </button>
                </div>
                {credential.credentialPDA && (
                  <div className="cid-credential-row">
                    <span className="cid-credential-label">PDA</span>
                    <button
                      className="cid-credential-value cid-credential-value--copy"
                      onClick={() => copyToClipboard(credential.credentialPDA || '', 'pda')}
                    >
                      {truncateAddress(credential.credentialPDA, 8)}
                      {copiedField === 'pda' ? <Icons.Check /> : <Icons.Copy />}
                    </button>
                  </div>
                )}
                <div className="cid-view-timestamps">
                  <div className="cid-timestamp-item">
                    <span>Issued At</span>
                    <code>{credential.issuedAt.toNumber()}</code>
                  </div>
                  <div className="cid-timestamp-item">
                    <span>Expires At</span>
                    <code>{credential.expiresAt.toNumber()}</code>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'vc' && (
              <div className="cid-view-vc">
                {credential.verifiableCredential ? (
                  <>
                    <div className="cid-credential-row">
                      <span className="cid-credential-label">Types</span>
                      <div className="cid-vc-types">
                        {credential.verifiableCredential.type.map((t, i) => (
                          <span key={i} className="cid-vc-type-tag">{t}</span>
                        ))}
                      </div>
                    </div>
                    {credential.verifiableCredential.proof && (
                      <div className="cid-credential-row">
                        <span className="cid-credential-label">Proof Type</span>
                        <span className="cid-credential-value cid-credential-value--proof">
                          {credential.verifiableCredential.proof.type}
                        </span>
                      </div>
                    )}
                    <div className="cid-vc-json-box">
                      <div className="cid-vc-json-header">
                        <span>Full JSON</span>
                        <button
                          className="cid-vc-copy-btn"
                          onClick={() => copyToClipboard(JSON.stringify(credential.verifiableCredential, null, 2), 'vc-json')}
                        >
                          {copiedField === 'vc-json' ? 'Copied!' : 'Copy'}
                        </button>
                      </div>
                      <pre>{JSON.stringify(credential.verifiableCredential, null, 2)}</pre>
                    </div>
                  </>
                ) : (
                  <div className="cid-vc-empty">
                    <Icons.FileText />
                    <p>W3C VC data not available</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="cid-view-actions">
            <button className="cid-btn cid-btn--ghost" onClick={() => setModalMode('create')}>
              <Icons.ArrowRight />
              Add New Credential
            </button>
            <button className="cid-btn cid-btn--primary" onClick={closeModal}>
              Continue
              <Icons.ArrowRight />
            </button>
          </div>
        </div>
      )
    }

    // Connect wallet
    if (!connected && !connecting && !publicKey) {
      return (
        <div className="cid-content-center cid-fade-in">
          <div className="cid-icon-large cid-icon-large--dashed">
            <Icons.Wallet />
          </div>
          <h3>Connect Your Wallet</h3>
          <p className="cid-text-muted">
            Connect your Solana wallet to verify your identity and receive an on-chain credential.
          </p>
          <div className="cid-hint-box">
            <Icons.AlertCircle />
            <span>Use the wallet button in the application header to connect</span>
          </div>
        </div>
      )
    }

    // Connecting state
    if (connecting || (connected && !publicKey)) {
      return (
        <div className="cid-content-center cid-fade-in">
          <div className="cid-spinner-container">
            <div className="cid-spinner" />
            <div className="cid-spinner-glow" />
          </div>
          <h3>{connecting ? 'Connecting Wallet...' : 'Loading Wallet...'}</h3>
          <p className="cid-text-muted">Please wait while we connect to your wallet</p>
        </div>
      )
    }

    // Credential type selection (if not pre-selected)
    if (!selectedCredentialType) {
      return (
        <CredentialTypeSelector
          selectedType={selectedCredentialType}
          onSelect={setSelectedCredentialType}
        />
      )
    }

    // Verification steps
    if (currentMethod && publicKey) {
      return (
        <div className="cid-verification-flow">
          <VerificationProgress
            methods={requiredMethods}
            completedMethods={completedMethods}
            currentMethod={currentMethod}
          />

          {currentMethod === 'email' && (
            <EmailVerificationStep
              email={email}
              onEmailChange={setEmail}
              onSubmit={handleEmailSubmit}
              isSubmitting={isSubmitting}
              error={localError}
              codeSent={emailCodeSent}
              verificationCode={verificationCode}
              onCodeChange={setVerificationCode}
              onVerifyCode={handleEmailCodeVerify}
              onResendCode={() => { setEmailCodeSent(false); setVerificationCode(''); }}
            />
          )}

          {currentMethod === 'cpf' && (
            <TaxIdVerificationStep
              type="cpf"
              value={cpf}
              onChange={setCpf}
              onSubmit={handleTaxIdSubmit}
              isSubmitting={isSubmitting}
              error={localError}
            />
          )}

          {currentMethod === 'cnpj' && (
            <TaxIdVerificationStep
              type="cnpj"
              value={cnpj}
              onChange={setCnpj}
              onSubmit={handleTaxIdSubmit}
              isSubmitting={isSubmitting}
              error={localError}
            />
          )}

          {currentMethod === 'document' && (
            <DocumentUploadStep
              selectedFile={documentFile}
              onFileSelect={setDocumentFile}
              onSubmit={handleDocumentSubmit}
              isSubmitting={isSubmitting}
              error={localError}
            />
          )}

          {currentMethod === 'facial' && (
            <FacialRecognitionStep
              onCapture={handleFacialCapture}
              onError={handleFacialError}
              onStatusChange={handleFacialStatusChange}
              isCompleted={facialStatus === 'completed'}
              error={localError}
            />
          )}
        </div>
      )
    }

    // Final submission / issuing state
    if (isSubmitting) {
      return (
        <div className="cid-content-center cid-fade-in">
          <div className="cid-spinner-container">
            <div className="cid-spinner" />
            <div className="cid-spinner-glow" />
          </div>
          <h3>Issuing Credential...</h3>
          <p className="cid-text-muted">Creating your on-chain verifiable credential</p>
        </div>
      )
    }

    // Default: show verification complete, waiting for issue
    return (
      <div className="cid-content-center cid-fade-in">
        <div className="cid-success-icon">
          <Icons.Check />
        </div>
        <h3>Verification Complete</h3>
        <p className="cid-text-muted">All verification steps completed successfully</p>
        <button
          className="cid-btn cid-btn--primary cid-btn--full"
          onClick={handleFinalSubmit}
        >
          Issue Credential <Icons.ArrowRight />
        </button>
      </div>
    )
  }

  return (
    <div
      className={clsx('cid-backdrop', theme, { 'cid-backdrop--visible': isVisible })}
      onClick={handleBackdropClick}
    >
      <div className={clsx('cid-modal cid-modal--wide', { 'cid-modal--visible': isVisible })}>
        {/* Close */}
        <button className="cid-close" onClick={closeModal} aria-label="Close">
          <Icons.Close />
        </button>

        <div className="cid-modal-layout">
          {/* Left Panel - Info */}
          <div className="cid-panel cid-panel--info">
            <div className="cid-panel-header">
              <div className="cid-brand">
                <div className="cid-brand-logo">
                  <Icons.Shield />
                </div>
                <div>
                  <h2>{config.branding?.companyName || 'Credential ID'}</h2>
                  <span className="cid-brand-tagline">Decentralized Identity</span>
                </div>
              </div>
            </div>

            <div className="cid-panel-body">
              {/* Selected Credential Type */}
              {credentialConfig && (
                <div className="cid-info-card cid-info-card--selected">
                  <div className="cid-info-card-header">
                    <credentialConfig.icon />
                    <span>{credentialConfig.label}</span>
                    <button
                      className="cid-change-btn"
                      onClick={() => {
                        setSelectedCredentialType(null)
                        setCurrentMethod(null)
                        setCompletedMethods([])
                      }}
                    >
                      Change
                    </button>
                  </div>
                  <p className="cid-info-card-desc">{credentialConfig.description}</p>
                </div>
              )}

              {/* Connected Wallet */}
              {connected && publicKey && (
                <div className="cid-info-card cid-info-card--wallet">
                  <div className="cid-info-card-header">
                    <Icons.Wallet />
                    <span>Connected Wallet</span>
                    <span className="cid-status-dot cid-status-dot--active" />
                  </div>
                  <div className="cid-wallet-info">
                    {walletInfo?.adapter.icon && (
                      <img src={walletInfo.adapter.icon} alt={walletInfo.adapter.name} className="cid-wallet-icon" />
                    )}
                    <div className="cid-wallet-details">
                      <span className="cid-wallet-name">{walletInfo?.adapter.name || 'Wallet'}</span>
                      <button
                        className="cid-wallet-address"
                        onClick={() => copyToClipboard(publicKey.toBase58(), 'wallet')}
                        title="Click to copy"
                      >
                        {truncateAddress(publicKey.toBase58())}
                        {copiedField === 'wallet' ? <Icons.Check /> : <Icons.Copy />}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* DID Info */}
              {did && (
                <div className="cid-info-card cid-info-card--did">
                  <div className="cid-info-card-header">
                    <Icons.Globe />
                    <span>W3C DID</span>
                  </div>
                  <button
                    className="cid-did-value"
                    onClick={() => copyToClipboard(did, 'did')}
                    title="Click to copy"
                  >
                    {truncateAddress(did, 12)}
                    {copiedField === 'did' ? <Icons.Check /> : <Icons.Copy />}
                  </button>
                </div>
              )}

              {/* Network */}
              <div className="cid-info-card cid-info-card--network">
                <div className="cid-info-card-header">
                  <Icons.Globe />
                  <span>Network</span>
                </div>
                <span className={clsx('cid-network-badge', `cid-network-badge--${config.network}`)}>
                  {config.network}
                </span>
              </div>

              {/* Progress Steps */}
              <div className="cid-steps-vertical">
                {STEPS.map((step, index) => {
                  const currentIndex = getCurrentStepIndex()
                  const isCompleted = index < currentIndex
                  const isCurrent = index === currentIndex && state.currentStep !== 'success'
                  const StepIcon = step.icon

                  return (
                    <div
                      key={step.id}
                      className={clsx('cid-step-v', {
                        'cid-step-v--completed': isCompleted,
                        'cid-step-v--current': isCurrent,
                      })}
                    >
                      <div className="cid-step-v-indicator">
                        {isCompleted ? <Icons.Check /> : <StepIcon />}
                      </div>
                      <span className="cid-step-v-title">{step.title}</span>
                      {index < STEPS.length - 1 && <div className="cid-step-v-line" />}
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="cid-panel-footer">
              <p>Powered by <strong>Credential ID Protocol</strong></p>
              <div className="cid-footer-links">
                {config.branding?.privacyPolicyUrl && (
                  <a href={config.branding.privacyPolicyUrl} target="_blank" rel="noopener noreferrer">
                    Privacy <Icons.ExternalLink />
                  </a>
                )}
                {config.branding?.termsUrl && (
                  <a href={config.branding.termsUrl} target="_blank" rel="noopener noreferrer">
                    Terms <Icons.ExternalLink />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Right Panel - Content */}
          <div className="cid-panel cid-panel--content">
            {renderContent()}

            {/* Error display */}
            {error && state.currentStep !== 'error' && !isSubmitting && (
              <div className="cid-error-inline cid-fade-in">
                <Icons.AlertCircle />
                <span>{error}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
