import { useState } from 'react'
import {
  useCredential,
  CredentialType,
  type KYCFormData,
  type KYCSessionResult,
} from '@credential-id/react'

// Icons
const UserIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
)

const DocumentIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
    <polyline points="14,2 14,8 20,8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10,9 9,9 8,9" />
  </svg>
)

const CheckIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="20,6 9,17 4,12" />
  </svg>
)

const LoadingIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="animate-spin">
    <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
    <path d="M12 2a10 10 0 0110 10" strokeLinecap="round" />
  </svg>
)

const AlertIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
)

interface KYCFormProps {
  onSuccess?: (result: KYCSessionResult) => void
  onCancel?: () => void
}

type Step = 'select-type' | 'fill-form' | 'submitting' | 'success' | 'error'

export function KYCForm({ onSuccess, onCancel }: KYCFormProps) {
  const {
    state,
    wallet,
    createKYCSession,
    updateKYCSessionData,
    submitKYCSession,
  } = useCredential()

  const [step, setStep] = useState<Step>('select-type')
  const [credentialType, setCredentialType] = useState<CredentialType>(CredentialType.BrazilianCpf)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [result, setResult] = useState<KYCSessionResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Form fields
  const [fullName, setFullName] = useState('')
  const [cpf, setCpf] = useState('')
  const [cnpj, setCnpj] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [country, setCountry] = useState('BR')

  const formatCPF = (value: string) => {
    const digits = value.replace(/\D/g, '')
    if (digits.length <= 3) return digits
    if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`
    if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`
  }

  const formatCNPJ = (value: string) => {
    const digits = value.replace(/\D/g, '')
    if (digits.length <= 2) return digits
    if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`
    if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`
    if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`
  }

  const handleTypeSelect = async () => {
    if (!wallet?.publicKey) {
      setError('Wallet not connected')
      return
    }

    setError(null)
    const newSessionId = await createKYCSession(credentialType)

    if (newSessionId) {
      setSessionId(newSessionId)
      setStep('fill-form')
    } else {
      setError(state.error || 'Failed to create session')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!sessionId) {
      setError('No active session')
      return
    }

    setError(null)
    setStep('submitting')

    // Build form data based on credential type
    const formData: KYCFormData = { fullName, country }

    if (credentialType === CredentialType.BrazilianCpf) {
      formData.cpf = cpf.replace(/\D/g, '')
    } else if (credentialType === CredentialType.BrazilianCnpj) {
      formData.cnpj = cnpj.replace(/\D/g, '')
    } else {
      formData.dateOfBirth = dateOfBirth
    }

    // Update session with form data
    const updated = await updateKYCSessionData(sessionId, formData)

    if (!updated) {
      setError(state.error || 'Failed to update session data')
      setStep('fill-form')
      return
    }

    // Submit for verification
    const submitResult = await submitKYCSession(sessionId)

    if (submitResult.success) {
      setResult(submitResult)
      setStep('success')
      onSuccess?.(submitResult)
    } else {
      setError(submitResult.error || 'Verification failed')
      setStep('error')
    }
  }

  const credentialTypes = [
    { value: CredentialType.BrazilianCpf, label: 'CPF (Brazilian)', description: 'For Brazilian individuals' },
    { value: CredentialType.BrazilianCnpj, label: 'CNPJ (Brazilian)', description: 'For Brazilian companies' },
    { value: CredentialType.KycBasic, label: 'KYC Basic', description: 'Basic identity verification' },
    { value: CredentialType.KycFull, label: 'KYC Full', description: 'Full identity verification' },
  ]

  // Select credential type
  if (step === 'select-type') {
    return (
      <div className="kyc-form">
        <div className="kyc-header">
          <DocumentIcon />
          <h3>Create Verifiable Credential</h3>
          <p>Select the type of credential you want to create</p>
        </div>

        <div className="kyc-type-list">
          {credentialTypes.map((type) => (
            <label
              key={type.value}
              className={`kyc-type-option ${credentialType === type.value ? 'selected' : ''}`}
            >
              <input
                type="radio"
                name="credentialType"
                value={type.value}
                checked={credentialType === type.value}
                onChange={() => setCredentialType(type.value as CredentialType)}
              />
              <div className="kyc-type-info">
                <span className="kyc-type-label">{type.label}</span>
                <span className="kyc-type-desc">{type.description}</span>
              </div>
              {credentialType === type.value && <CheckIcon />}
            </label>
          ))}
        </div>

        {error && (
          <div className="kyc-error">
            <AlertIcon />
            <span>{error}</span>
          </div>
        )}

        <div className="kyc-actions">
          {onCancel && (
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleTypeSelect}
            disabled={state.loading || !wallet?.publicKey}
          >
            {state.loading ? <LoadingIcon /> : 'Continue'}
          </button>
        </div>
      </div>
    )
  }

  // Fill form
  if (step === 'fill-form') {
    return (
      <div className="kyc-form">
        <div className="kyc-header">
          <UserIcon />
          <h3>Enter Your Information</h3>
          <p>Fill in the required fields to verify your identity</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="kyc-field">
            <label htmlFor="fullName">Full Name</label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              required
              minLength={2}
            />
          </div>

          {credentialType === CredentialType.BrazilianCpf && (
            <div className="kyc-field">
              <label htmlFor="cpf">CPF</label>
              <input
                id="cpf"
                type="text"
                value={cpf}
                onChange={(e) => setCpf(formatCPF(e.target.value))}
                placeholder="000.000.000-00"
                required
                maxLength={14}
              />
            </div>
          )}

          {credentialType === CredentialType.BrazilianCnpj && (
            <div className="kyc-field">
              <label htmlFor="cnpj">CNPJ</label>
              <input
                id="cnpj"
                type="text"
                value={cnpj}
                onChange={(e) => setCnpj(formatCNPJ(e.target.value))}
                placeholder="00.000.000/0000-00"
                required
                maxLength={18}
              />
            </div>
          )}

          {(credentialType === CredentialType.KycBasic || credentialType === CredentialType.KycFull) && (
            <>
              <div className="kyc-field">
                <label htmlFor="dateOfBirth">Date of Birth</label>
                <input
                  id="dateOfBirth"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  required
                />
              </div>
              <div className="kyc-field">
                <label htmlFor="country">Country</label>
                <select
                  id="country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  required
                >
                  <option value="BR">Brazil</option>
                  <option value="US">United States</option>
                  <option value="PT">Portugal</option>
                  <option value="AR">Argentina</option>
                </select>
              </div>
            </>
          )}

          {error && (
            <div className="kyc-error">
              <AlertIcon />
              <span>{error}</span>
            </div>
          )}

          <div className="kyc-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setStep('select-type')}
            >
              Back
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={state.loading}
            >
              {state.loading ? <LoadingIcon /> : 'Submit for Verification'}
            </button>
          </div>
        </form>
      </div>
    )
  }

  // Submitting
  if (step === 'submitting') {
    return (
      <div className="kyc-form">
        <div className="kyc-status">
          <div className="kyc-spinner">
            <LoadingIcon />
          </div>
          <h3>Processing Verification</h3>
          <p>Verifying your information and issuing credential on-chain...</p>
          <div className="kyc-steps">
            <div className="kyc-step completed">
              <CheckIcon />
              <span>Session created</span>
            </div>
            <div className="kyc-step completed">
              <CheckIcon />
              <span>Data submitted</span>
            </div>
            <div className="kyc-step active">
              <LoadingIcon />
              <span>Issuing on-chain credential</span>
            </div>
            <div className="kyc-step">
              <span className="kyc-step-dot" />
              <span>Creating W3C Verifiable Credential</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Success
  if (step === 'success' && result) {
    return (
      <div className="kyc-form">
        <div className="kyc-success">
          <div className="kyc-success-icon">
            <CheckIcon />
          </div>
          <h3>Credential Issued Successfully!</h3>
          <p>Your verifiable credential has been created on Solana blockchain.</p>

          <div className="kyc-result-details">
            {result.holderDid && (
              <div className="kyc-result-item">
                <span className="kyc-result-label">Your DID</span>
                <code className="kyc-result-value">{result.holderDid}</code>
              </div>
            )}
            {result.credentialPDA && (
              <div className="kyc-result-item">
                <span className="kyc-result-label">Credential PDA</span>
                <code className="kyc-result-value">{result.credentialPDA}</code>
              </div>
            )}
            {result.signature && (
              <div className="kyc-result-item">
                <span className="kyc-result-label">Transaction</span>
                <a
                  href={`https://explorer.solana.com/tx/${result.signature}?cluster=devnet`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kyc-result-link"
                >
                  View on Solana Explorer
                </a>
              </div>
            )}
          </div>

          {result.verifiableCredential && (
            <div className="kyc-vc-preview">
              <h4>W3C Verifiable Credential</h4>
              <pre className="kyc-vc-json">
                {JSON.stringify(result.verifiableCredential, null, 2)}
              </pre>
            </div>
          )}

          <div className="kyc-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={onCancel}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Error
  if (step === 'error') {
    return (
      <div className="kyc-form">
        <div className="kyc-error-state">
          <div className="kyc-error-icon">
            <AlertIcon />
          </div>
          <h3>Verification Failed</h3>
          <p>{error || 'An error occurred during verification'}</p>

          <div className="kyc-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setError(null)
                setStep('fill-form')
              }}
            >
              Try Again
            </button>
            {onCancel && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={onCancel}
              >
                Close
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return null
}
