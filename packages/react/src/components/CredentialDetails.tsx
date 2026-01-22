import { useState } from 'react'
import { type Credential, CredentialType, CredentialStatus } from '../types'
import { clsx } from 'clsx'

interface CredentialDetailsProps {
  credential: Credential
  /** Refresh handler */
  onRefresh?: () => void
  /** Revoke handler */
  onRevoke?: () => void
  /** Download handler */
  onDownload?: () => void
  /** Close handler */
  onClose?: () => void
  /** Show close button */
  showClose?: boolean
  /** Custom class name */
  className?: string
}

const credentialTypeLabels: Record<CredentialType, string> = {
  [CredentialType.KycBasic]: 'Basic KYC Verification',
  [CredentialType.KycFull]: 'Full KYC Verification',
  [CredentialType.AccreditedInvestor]: 'Accredited Investor',
  [CredentialType.QualifiedPurchaser]: 'Qualified Purchaser',
  [CredentialType.BrazilianCpf]: 'CPF Verification (Brazil)',
  [CredentialType.BrazilianCnpj]: 'CNPJ Verification (Brazil)',
}

const credentialTypeDescriptions: Record<CredentialType, string> = {
  [CredentialType.KycBasic]: 'Basic identity verification through email and document validation.',
  [CredentialType.KycFull]: 'Comprehensive identity verification with document and biometric checks.',
  [CredentialType.AccreditedInvestor]: 'Verified accredited investor status per SEC regulations.',
  [CredentialType.QualifiedPurchaser]: 'Verified qualified purchaser status for sophisticated investments.',
  [CredentialType.BrazilianCpf]: 'Brazilian individual taxpayer registry (CPF) verification.',
  [CredentialType.BrazilianCnpj]: 'Brazilian corporate taxpayer registry (CNPJ) verification.',
}

const statusConfig: Record<CredentialStatus, { label: string; color: string; bgColor: string; description: string }> = {
  [CredentialStatus.Active]: {
    label: 'Active',
    color: '#10b981',
    bgColor: 'rgba(16, 185, 129, 0.1)',
    description: 'This credential is valid and can be used for verification.',
  },
  [CredentialStatus.Expired]: {
    label: 'Expired',
    color: '#f59e0b',
    bgColor: 'rgba(245, 158, 11, 0.1)',
    description: 'This credential has expired and needs to be renewed.',
  },
  [CredentialStatus.Revoked]: {
    label: 'Revoked',
    color: '#ef4444',
    bgColor: 'rgba(239, 68, 68, 0.1)',
    description: 'This credential has been revoked and is no longer valid.',
  },
  [CredentialStatus.Suspended]: {
    label: 'Suspended',
    color: '#6b7280',
    bgColor: 'rgba(107, 114, 128, 0.1)',
    description: 'This credential is temporarily suspended.',
  },
}

export function CredentialDetails({
  credential,
  onRefresh,
  onRevoke,
  onDownload,
  onClose,
  showClose = true,
  className,
}: CredentialDetailsProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'technical' | 'vc' | 'history'>('overview')
  const [copiedField, setCopiedField] = useState<string | null>(null)

  const status = statusConfig[credential.status]
  const typeLabel = credentialTypeLabels[credential.credentialType]
  const typeDescription = credentialTypeDescriptions[credential.credentialType]

  const issuedDate = new Date(credential.issuedAt.toNumber() * 1000)
  const expiresDate = new Date(credential.expiresAt.toNumber() * 1000)
  const lastVerifiedDate = new Date(credential.lastVerifiedAt.toNumber() * 1000)
  const now = new Date()
  const daysUntilExpiry = Math.ceil((expiresDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  const isExpiringSoon = daysUntilExpiry > 0 && daysUntilExpiry <= 30

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedField(field)
      setTimeout(() => setCopiedField(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const CopyButton = ({ text, field }: { text: string; field: string }) => (
    <button
      className="cid-details__copy-btn"
      onClick={() => copyToClipboard(text, field)}
      title="Copy to clipboard"
    >
      {copiedField === field ? (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M11 4L5.5 9.5 3 7" />
        </svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="4" y="4" width="8" height="8" rx="1" />
          <path d="M2 10V2h8" />
        </svg>
      )}
    </button>
  )

  return (
    <div className={clsx('cid-details', className)}>
      {/* Header */}
      <div className="cid-details__header">
        <div className="cid-details__header-content">
          <h2 className="cid-details__title">{typeLabel}</h2>
          <span
            className="cid-details__status"
            style={{ color: status.color, backgroundColor: status.bgColor }}
          >
            {status.label}
          </span>
        </div>

        {showClose && onClose && (
          <button className="cid-details__close" onClick={onClose} aria-label="Close">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 6L6 14M6 6l8 8" />
            </svg>
          </button>
        )}
      </div>

      {/* Status Banner */}
      {(credential.status !== CredentialStatus.Active || isExpiringSoon) && (
        <div
          className="cid-details__banner"
          style={{ borderColor: status.color, backgroundColor: status.bgColor }}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke={status.color} strokeWidth="2">
            {credential.status === CredentialStatus.Active ? (
              <>
                <circle cx="10" cy="10" r="8" />
                <path d="M10 6v4" />
                <circle cx="10" cy="13" r="0.5" fill={status.color} />
              </>
            ) : (
              <>
                <circle cx="10" cy="10" r="8" />
                <path d="M10 7v3" />
                <circle cx="10" cy="13" r="0.5" fill={status.color} />
              </>
            )}
          </svg>
          <div>
            <strong>
              {isExpiringSoon && credential.status === CredentialStatus.Active
                ? `Expires in ${daysUntilExpiry} days`
                : status.label}
            </strong>
            <p>{status.description}</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="cid-details__tabs">
        <button
          className={clsx('cid-details__tab', activeTab === 'overview' && 'cid-details__tab--active')}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={clsx('cid-details__tab', activeTab === 'technical' && 'cid-details__tab--active')}
          onClick={() => setActiveTab('technical')}
        >
          On-Chain
        </button>
        <button
          className={clsx('cid-details__tab', activeTab === 'vc' && 'cid-details__tab--active')}
          onClick={() => setActiveTab('vc')}
        >
          W3C VC
        </button>
        <button
          className={clsx('cid-details__tab', activeTab === 'history' && 'cid-details__tab--active')}
          onClick={() => setActiveTab('history')}
        >
          History
        </button>
      </div>

      {/* Tab Content */}
      <div className="cid-details__content">
        {activeTab === 'overview' && (
          <div className="cid-details__overview">
            <div className="cid-details__section">
              <h3>About This Credential</h3>
              <p>{typeDescription}</p>
            </div>

            <div className="cid-details__section">
              <h3>Validity Period</h3>
              <div className="cid-details__timeline">
                <div className="cid-details__timeline-item">
                  <div className="cid-details__timeline-dot cid-details__timeline-dot--issued" />
                  <div className="cid-details__timeline-content">
                    <span className="cid-details__timeline-label">Issued</span>
                    <span className="cid-details__timeline-date">{formatDate(issuedDate)}</span>
                  </div>
                </div>
                <div className="cid-details__timeline-line" />
                <div className="cid-details__timeline-item">
                  <div
                    className={clsx(
                      'cid-details__timeline-dot',
                      isExpiringSoon ? 'cid-details__timeline-dot--warning' : 'cid-details__timeline-dot--expires'
                    )}
                  />
                  <div className="cid-details__timeline-content">
                    <span className="cid-details__timeline-label">
                      {expiresDate < now ? 'Expired' : 'Expires'}
                    </span>
                    <span className="cid-details__timeline-date">{formatDate(expiresDate)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="cid-details__section">
              <h3>Decentralized Identifier (DID)</h3>
              <div className="cid-details__field-box">
                <code className="cid-details__did">{credential.did}</code>
                <CopyButton text={credential.did} field="did" />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'technical' && (
          <div className="cid-details__technical">
            <div className="cid-details__field-group">
              <div className="cid-details__field">
                <label>Holder Address</label>
                <div className="cid-details__field-value">
                  <code>{credential.holder.toBase58()}</code>
                  <CopyButton text={credential.holder.toBase58()} field="holder" />
                </div>
              </div>

              <div className="cid-details__field">
                <label>Issuer Address</label>
                <div className="cid-details__field-value">
                  <code>{credential.issuer.toBase58()}</code>
                  <CopyButton text={credential.issuer.toBase58()} field="issuer" />
                </div>
              </div>

              <div className="cid-details__field">
                <label>Credential Type</label>
                <div className="cid-details__field-value">
                  <code>{credential.credentialType}</code>
                </div>
              </div>

              <div className="cid-details__field">
                <label>Status</label>
                <div className="cid-details__field-value">
                  <code>{credential.status}</code>
                </div>
              </div>

              <div className="cid-details__field">
                <label>Version</label>
                <div className="cid-details__field-value">
                  <code>{credential.version}</code>
                </div>
              </div>

              <div className="cid-details__field">
                <label>PDA Bump</label>
                <div className="cid-details__field-value">
                  <code>{credential.bump}</code>
                </div>
              </div>

              {credential.metadataUri && (
                <div className="cid-details__field">
                  <label>Metadata URI</label>
                  <div className="cid-details__field-value">
                    <a
                      href={credential.metadataUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cid-details__link"
                    >
                      {credential.metadataUri}
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M9 3L3 9M9 3H5M9 3v4" />
                      </svg>
                    </a>
                  </div>
                </div>
              )}

              {credential.revocationReason && (
                <div className="cid-details__field cid-details__field--error">
                  <label>Revocation Reason</label>
                  <div className="cid-details__field-value">
                    <span>{credential.revocationReason}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="cid-details__section">
              <h3>Timestamps (Unix)</h3>
              <div className="cid-details__timestamps">
                <div className="cid-details__timestamp">
                  <span>Issued At</span>
                  <code>{credential.issuedAt.toNumber()}</code>
                </div>
                <div className="cid-details__timestamp">
                  <span>Expires At</span>
                  <code>{credential.expiresAt.toNumber()}</code>
                </div>
                <div className="cid-details__timestamp">
                  <span>Last Verified</span>
                  <code>{credential.lastVerifiedAt.toNumber()}</code>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'vc' && (
          <div className="cid-details__vc">
            {credential.verifiableCredential ? (
              <>
                <div className="cid-details__section">
                  <h3>W3C Verifiable Credential</h3>
                  <p className="cid-details__vc-intro">
                    This is a W3C compliant Verifiable Credential following the{' '}
                    <a href="https://www.w3.org/TR/vc-data-model/" target="_blank" rel="noopener noreferrer">
                      VC Data Model
                    </a>
                  </p>
                </div>

                <div className="cid-details__field-group">
                  <div className="cid-details__field">
                    <label>Credential ID</label>
                    <div className="cid-details__field-value">
                      <code>{credential.verifiableCredential.id}</code>
                      <CopyButton text={credential.verifiableCredential.id} field="vc-id" />
                    </div>
                  </div>

                  <div className="cid-details__field">
                    <label>Type</label>
                    <div className="cid-details__field-value">
                      <code>{credential.verifiableCredential.type.join(', ')}</code>
                    </div>
                  </div>

                  <div className="cid-details__field">
                    <label>Issuer DID</label>
                    <div className="cid-details__field-value">
                      <code>
                        {typeof credential.verifiableCredential.issuer === 'string'
                          ? credential.verifiableCredential.issuer
                          : credential.verifiableCredential.issuer.id}
                      </code>
                      <CopyButton
                        text={
                          typeof credential.verifiableCredential.issuer === 'string'
                            ? credential.verifiableCredential.issuer
                            : credential.verifiableCredential.issuer.id
                        }
                        field="issuer-did"
                      />
                    </div>
                  </div>

                  <div className="cid-details__field">
                    <label>Holder DID (Subject)</label>
                    <div className="cid-details__field-value">
                      <code>{credential.verifiableCredential.credentialSubject.id}</code>
                      <CopyButton text={credential.verifiableCredential.credentialSubject.id} field="holder-did" />
                    </div>
                  </div>

                  <div className="cid-details__field">
                    <label>Issuance Date</label>
                    <div className="cid-details__field-value">
                      <code>{credential.verifiableCredential.issuanceDate}</code>
                    </div>
                  </div>

                  {credential.verifiableCredential.expirationDate && (
                    <div className="cid-details__field">
                      <label>Expiration Date</label>
                      <div className="cid-details__field-value">
                        <code>{credential.verifiableCredential.expirationDate}</code>
                      </div>
                    </div>
                  )}
                </div>

                {credential.verifiableCredential.credentialSubject && (
                  <div className="cid-details__section">
                    <h3>Credential Subject</h3>
                    <div className="cid-details__json-box">
                      <pre>
                        {JSON.stringify(
                          Object.fromEntries(
                            Object.entries(credential.verifiableCredential.credentialSubject).filter(
                              ([key]) => key !== 'id'
                            )
                          ),
                          null,
                          2
                        )}
                      </pre>
                      <CopyButton
                        text={JSON.stringify(credential.verifiableCredential.credentialSubject, null, 2)}
                        field="subject"
                      />
                    </div>
                  </div>
                )}

                {credential.verifiableCredential.proof && (
                  <div className="cid-details__section">
                    <h3>Cryptographic Proof</h3>
                    <div className="cid-details__field-group">
                      <div className="cid-details__field">
                        <label>Proof Type</label>
                        <div className="cid-details__field-value">
                          <code>{credential.verifiableCredential.proof.type}</code>
                        </div>
                      </div>
                      <div className="cid-details__field">
                        <label>Created</label>
                        <div className="cid-details__field-value">
                          <code>{credential.verifiableCredential.proof.created}</code>
                        </div>
                      </div>
                      <div className="cid-details__field">
                        <label>Verification Method</label>
                        <div className="cid-details__field-value">
                          <code>{credential.verifiableCredential.proof.verificationMethod}</code>
                        </div>
                      </div>
                      <div className="cid-details__field">
                        <label>Proof Value (Signature)</label>
                        <div className="cid-details__field-value">
                          <code className="cid-details__proof-value">
                            {credential.verifiableCredential.proof.proofValue.slice(0, 32)}...
                          </code>
                          <CopyButton text={credential.verifiableCredential.proof.proofValue} field="proof" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="cid-details__section">
                  <h3>Full W3C VC JSON</h3>
                  <div className="cid-details__json-box cid-details__json-box--full">
                    <pre>{JSON.stringify(credential.verifiableCredential, null, 2)}</pre>
                    <CopyButton text={JSON.stringify(credential.verifiableCredential, null, 2)} field="full-vc" />
                  </div>
                </div>
              </>
            ) : (
              <div className="cid-details__vc-empty">
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="8" y="8" width="32" height="32" rx="4" />
                  <path d="M16 20h16M16 28h10" />
                </svg>
                <h3>W3C VC Not Available</h3>
                <p>
                  This credential was issued without W3C Verifiable Credential metadata.
                  The on-chain data is still valid for verification.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="cid-details__history">
            <div className="cid-details__history-list">
              <div className="cid-details__history-item">
                <div className="cid-details__history-icon cid-details__history-icon--issued">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M8 3v10M3 8h10" />
                  </svg>
                </div>
                <div className="cid-details__history-content">
                  <span className="cid-details__history-title">Credential Issued</span>
                  <span className="cid-details__history-date">{formatDate(issuedDate)}</span>
                  <span className="cid-details__history-meta">
                    Issued by {credential.issuer.toBase58().slice(0, 8)}...
                  </span>
                </div>
              </div>

              {lastVerifiedDate.getTime() !== issuedDate.getTime() && (
                <div className="cid-details__history-item">
                  <div className="cid-details__history-icon cid-details__history-icon--verified">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M13 4L6 11 3 8" />
                    </svg>
                  </div>
                  <div className="cid-details__history-content">
                    <span className="cid-details__history-title">Last Verified</span>
                    <span className="cid-details__history-date">{formatDate(lastVerifiedDate)}</span>
                  </div>
                </div>
              )}

              {credential.status === CredentialStatus.Revoked && (
                <div className="cid-details__history-item">
                  <div className="cid-details__history-icon cid-details__history-icon--revoked">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="8" cy="8" r="6" />
                      <path d="M10 6L6 10M6 6l4 4" />
                    </svg>
                  </div>
                  <div className="cid-details__history-content">
                    <span className="cid-details__history-title">Credential Revoked</span>
                    <span className="cid-details__history-meta">{credential.revocationReason}</span>
                  </div>
                </div>
              )}

              {credential.status === CredentialStatus.Expired && (
                <div className="cid-details__history-item">
                  <div className="cid-details__history-icon cid-details__history-icon--expired">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="8" cy="8" r="6" />
                      <path d="M8 5v3l2 2" />
                    </svg>
                  </div>
                  <div className="cid-details__history-content">
                    <span className="cid-details__history-title">Credential Expired</span>
                    <span className="cid-details__history-date">{formatDate(expiresDate)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="cid-details__actions">
        {onDownload && (
          <button className="cid-btn cid-btn--secondary" onClick={onDownload}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M8 2v8m0 0l-3-3m3 3l3-3" />
              <path d="M2 12v2h12v-2" />
            </svg>
            Download VC
          </button>
        )}
        {onRefresh && credential.status === CredentialStatus.Active && (
          <button className="cid-btn cid-btn--primary" onClick={onRefresh}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 8a6 6 0 0 1 10.32-4.15M14 8a6 6 0 0 1-10.32 4.15" />
              <path d="M12 2v2h2M4 12v2H2" />
            </svg>
            Refresh
          </button>
        )}
        {onRevoke && credential.status === CredentialStatus.Active && (
          <button className="cid-btn cid-btn--danger" onClick={onRevoke}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="8" cy="8" r="6" />
              <path d="M10 6L6 10M6 6l4 4" />
            </svg>
            Revoke
          </button>
        )}
      </div>
    </div>
  )
}
