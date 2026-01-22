import { useState, useCallback } from 'react'
import { useCredential } from '../context/CredentialContext'
import { CredentialStatus, CredentialType } from '../types'
import { clsx } from 'clsx'

interface CredentialDashboardProps {
  /** Title override */
  title?: string
  /** Description override */
  description?: string
  /** Show the header section */
  showHeader?: boolean
  /** Show add/verify button */
  showAddButton?: boolean
  /** Custom add button handler (if not provided, opens modal) */
  onAddCredential?: () => void
  /** Layout mode */
  layout?: 'full' | 'compact' | 'card'
  /** Custom class name */
  className?: string
}

const credentialTypeLabels: Record<CredentialType, string> = {
  [CredentialType.KycBasic]: 'Basic KYC',
  [CredentialType.KycFull]: 'Full KYC',
  [CredentialType.AccreditedInvestor]: 'Accredited Investor',
  [CredentialType.QualifiedPurchaser]: 'Qualified Purchaser',
  [CredentialType.BrazilianCpf]: 'CPF (Brazil)',
  [CredentialType.BrazilianCnpj]: 'CNPJ (Brazil)',
}

const credentialTypeIcons: Record<CredentialType, JSX.Element> = {
  [CredentialType.KycBasic]: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
    </svg>
  ),
  [CredentialType.KycFull]: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
      <path d="M16 4l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  [CredentialType.AccreditedInvestor]: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2L2 7l10 5 10-5-10-5z" />
      <path d="M2 17l10 5 10-5" />
      <path d="M2 12l10 5 10-5" />
    </svg>
  ),
  [CredentialType.QualifiedPurchaser]: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M12 12a3 3 0 100-6 3 3 0 000 6z" />
      <path d="M6 20v-2a4 4 0 014-4h4a4 4 0 014 4v2" />
    </svg>
  ),
  [CredentialType.BrazilianCpf]: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M7 8h10M7 12h6M7 16h8" />
    </svg>
  ),
  [CredentialType.BrazilianCnpj]: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 9h6v6H9z" />
      <path d="M9 3v6M15 3v6M9 15v6M15 15v6M3 9h6M3 15h6M15 9h6M15 15h6" />
    </svg>
  ),
}

export function CredentialDashboard({
  title = 'My Credentials',
  description = 'Manage your verifiable credentials',
  showHeader = true,
  showAddButton = true,
  onAddCredential,
  layout = 'full',
  className,
}: CredentialDashboardProps) {
  const { state, openModal, fetchCredential, wallet, config } = useCredential()
  const [activeView, setActiveView] = useState<'overview' | 'details' | 'vc'>('overview')
  const [refreshing, setRefreshing] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)

  const credential = state.credential

  const handleAddCredential = useCallback(() => {
    if (onAddCredential) {
      onAddCredential()
    } else {
      openModal()
    }
  }, [onAddCredential, openModal])

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await fetchCredential()
    } catch (error) {
      console.error('Refresh error:', error)
    } finally {
      setRefreshing(false)
    }
  }, [fetchCredential])

  const handleDownload = useCallback(() => {
    if (!credential) return

    const vcData = credential.verifiableCredential || {
      '@context': ['https://www.w3.org/2018/credentials/v1'],
      id: credential.did,
      type: ['VerifiableCredential', 'SolanaIdentityCredential'],
      issuer: credential.issuer.toBase58(),
      issuanceDate: new Date(credential.issuedAt.toNumber() * 1000).toISOString(),
      expirationDate: new Date(credential.expiresAt.toNumber() * 1000).toISOString(),
      credentialSubject: {
        id: credential.did,
        type: credential.credentialType,
        holder: credential.holder.toBase58(),
      },
    }

    const downloadData = credential.didDocument
      ? { verifiableCredential: vcData, didDocument: credential.didDocument }
      : vcData

    const blob = new Blob([JSON.stringify(downloadData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `credential-${credential.holder.toBase58().slice(0, 8)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [credential])

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedField(field)
      setTimeout(() => setCopiedField(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const getStatusColor = (status: CredentialStatus) => {
    switch (status) {
      case CredentialStatus.Active:
        return { bg: 'rgba(16, 185, 129, 0.1)', color: '#10b981', label: 'Active' }
      case CredentialStatus.Expired:
        return { bg: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', label: 'Expired' }
      case CredentialStatus.Revoked:
        return { bg: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', label: 'Revoked' }
      case CredentialStatus.Suspended:
        return { bg: 'rgba(107, 114, 128, 0.1)', color: '#6b7280', label: 'Suspended' }
      default:
        return { bg: 'rgba(107, 114, 128, 0.1)', color: '#6b7280', label: 'Unknown' }
    }
  }

  const getDaysUntilExpiry = () => {
    if (!credential) return 0
    const expiresAt = credential.expiresAt.toNumber() * 1000
    const now = Date.now()
    return Math.ceil((expiresAt - now) / (1000 * 60 * 60 * 24))
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  // Render empty state
  if (!wallet?.publicKey) {
    return (
      <div className={clsx('cid-dash', className)}>
        <div className="cid-dash__empty">
          <div className="cid-dash__empty-icon">
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="12" y="20" width="40" height="28" rx="4" />
              <circle cx="32" cy="34" r="8" />
              <path d="M28 34l3 3 5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h2>Connect Your Wallet</h2>
          <p>Connect your Solana wallet to view and manage your verifiable credentials.</p>
        </div>
      </div>
    )
  }

  // Render loading state
  if (state.loading) {
    return (
      <div className={clsx('cid-dash', className)}>
        <div className="cid-dash__loading">
          <div className="cid-dash__spinner" />
          <p>Loading credentials...</p>
        </div>
      </div>
    )
  }

  // Render no credential state
  if (!credential) {
    return (
      <div className={clsx('cid-dash', className)}>
        <div className="cid-dash__empty">
          <div className="cid-dash__empty-icon cid-dash__empty-icon--action">
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M32 8L8 20v16c0 14 10 26 24 28 14-2 24-14 24-28V20L32 8z" />
              <path d="M24 32l6 6 10-10" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h2>No Credentials Yet</h2>
          <p>Get verified to access decentralized services and prove your identity on-chain.</p>
          {showAddButton && (
            <button className="cid-dash__cta-btn" onClick={handleAddCredential}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10 4v12M4 10h12" />
              </svg>
              Get Verified
            </button>
          )}
        </div>
      </div>
    )
  }

  const statusInfo = getStatusColor(credential.status)
  const daysUntilExpiry = getDaysUntilExpiry()
  const isExpiringSoon = daysUntilExpiry > 0 && daysUntilExpiry <= 30

  return (
    <div className={clsx('cid-dash', `cid-dash--${layout}`, className)}>
      {/* Header */}
      {showHeader && (
        <div className="cid-dash__header">
          <div className="cid-dash__header-left">
            <h1 className="cid-dash__title">{title}</h1>
            <p className="cid-dash__subtitle">{description}</p>
          </div>
          <div className="cid-dash__header-right">
            <button
              className="cid-dash__icon-btn"
              onClick={handleRefresh}
              disabled={refreshing}
              title="Refresh"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className={refreshing ? 'cid-dash__spinning' : ''}
              >
                <path d="M1.5 9a7.5 7.5 0 0113.5-4.5M16.5 9a7.5 7.5 0 01-13.5 4.5" />
                <path d="M15 2v4h-4M3 16v-4h4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {showAddButton && (
              <button className="cid-dash__add-btn" onClick={handleAddCredential}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M8 3v10M3 8h10" />
                </svg>
                New Credential
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="cid-dash__content">
        {/* Credential Card */}
        <div className="cid-dash__card">
          {/* Card Header with Visual */}
          <div className="cid-dash__card-header">
            <div className="cid-dash__card-visual">
              <div className="cid-dash__card-icon">
                {credentialTypeIcons[credential.credentialType]}
              </div>
              <div className="cid-dash__card-pattern" />
            </div>
            <div className="cid-dash__card-info">
              <div className="cid-dash__card-type">
                {credentialTypeLabels[credential.credentialType]}
              </div>
              <span
                className="cid-dash__card-status"
                style={{ background: statusInfo.bg, color: statusInfo.color }}
              >
                {statusInfo.label}
              </span>
            </div>
          </div>

          {/* Expiry Warning */}
          {isExpiringSoon && credential.status === CredentialStatus.Active && (
            <div className="cid-dash__card-warning">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="8" cy="8" r="6" />
                <path d="M8 5v3M8 10h.01" />
              </svg>
              <span>Expires in {daysUntilExpiry} days</span>
            </div>
          )}

          {/* Navigation Tabs */}
          <div className="cid-dash__tabs">
            <button
              className={clsx('cid-dash__tab', activeView === 'overview' && 'cid-dash__tab--active')}
              onClick={() => setActiveView('overview')}
            >
              Overview
            </button>
            <button
              className={clsx('cid-dash__tab', activeView === 'details' && 'cid-dash__tab--active')}
              onClick={() => setActiveView('details')}
            >
              On-Chain
            </button>
            <button
              className={clsx('cid-dash__tab', activeView === 'vc' && 'cid-dash__tab--active')}
              onClick={() => setActiveView('vc')}
            >
              W3C VC
            </button>
          </div>

          {/* Tab Content */}
          <div className="cid-dash__tab-content">
            {activeView === 'overview' && (
              <div className="cid-dash__overview">
                {/* DID Section */}
                <div className="cid-dash__field">
                  <label>Decentralized Identifier (DID)</label>
                  <div className="cid-dash__field-value cid-dash__field-value--mono">
                    <span>{credential.did}</span>
                    <button
                      className="cid-dash__copy-btn"
                      onClick={() => copyToClipboard(credential.did, 'did')}
                    >
                      {copiedField === 'did' ? (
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
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="cid-dash__stats">
                  <div className="cid-dash__stat">
                    <div className="cid-dash__stat-icon cid-dash__stat-icon--green">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M2 8l4 4 8-8" />
                      </svg>
                    </div>
                    <div className="cid-dash__stat-info">
                      <span className="cid-dash__stat-label">Issued</span>
                      <span className="cid-dash__stat-value">{formatDate(credential.issuedAt.toNumber())}</span>
                    </div>
                  </div>
                  <div className="cid-dash__stat">
                    <div className={clsx('cid-dash__stat-icon', isExpiringSoon ? 'cid-dash__stat-icon--yellow' : 'cid-dash__stat-icon--gray')}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="8" cy="8" r="6" />
                        <path d="M8 5v3l2 1" />
                      </svg>
                    </div>
                    <div className="cid-dash__stat-info">
                      <span className="cid-dash__stat-label">Expires</span>
                      <span className="cid-dash__stat-value">{formatDate(credential.expiresAt.toNumber())}</span>
                    </div>
                  </div>
                </div>

                {/* Quick Info */}
                <div className="cid-dash__info-grid">
                  <div className="cid-dash__info-item">
                    <span className="cid-dash__info-label">Holder</span>
                    <span className="cid-dash__info-value">{credential.holder.toBase58().slice(0, 4)}...{credential.holder.toBase58().slice(-4)}</span>
                  </div>
                  <div className="cid-dash__info-item">
                    <span className="cid-dash__info-label">Issuer</span>
                    <span className="cid-dash__info-value">{credential.issuer.toBase58().slice(0, 4)}...{credential.issuer.toBase58().slice(-4)}</span>
                  </div>
                  <div className="cid-dash__info-item">
                    <span className="cid-dash__info-label">Version</span>
                    <span className="cid-dash__info-value">v{credential.version}</span>
                  </div>
                  <div className="cid-dash__info-item">
                    <span className="cid-dash__info-label">Network</span>
                    <span className="cid-dash__info-value">{config.network}</span>
                  </div>
                </div>
              </div>
            )}

            {activeView === 'details' && (
              <div className="cid-dash__details">
                <div className="cid-dash__field">
                  <label>Holder Address</label>
                  <div className="cid-dash__field-value cid-dash__field-value--mono">
                    <span>{credential.holder.toBase58()}</span>
                    <button
                      className="cid-dash__copy-btn"
                      onClick={() => copyToClipboard(credential.holder.toBase58(), 'holder')}
                    >
                      {copiedField === 'holder' ? '✓' : (
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="4" y="4" width="8" height="8" rx="1" />
                          <path d="M2 10V2h8" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div className="cid-dash__field">
                  <label>Issuer Address</label>
                  <div className="cid-dash__field-value cid-dash__field-value--mono">
                    <span>{credential.issuer.toBase58()}</span>
                    <button
                      className="cid-dash__copy-btn"
                      onClick={() => copyToClipboard(credential.issuer.toBase58(), 'issuer')}
                    >
                      {copiedField === 'issuer' ? '✓' : (
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="4" y="4" width="8" height="8" rx="1" />
                          <path d="M2 10V2h8" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {credential.credentialPDA && (
                  <div className="cid-dash__field">
                    <label>Credential PDA</label>
                    <div className="cid-dash__field-value cid-dash__field-value--mono">
                      <span>{credential.credentialPDA}</span>
                      <button
                        className="cid-dash__copy-btn"
                        onClick={() => copyToClipboard(credential.credentialPDA || '', 'pda')}
                      >
                        {copiedField === 'pda' ? '✓' : (
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="4" y="4" width="8" height="8" rx="1" />
                            <path d="M2 10V2h8" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <div className="cid-dash__timestamps">
                  <div className="cid-dash__timestamp">
                    <span>Issued At</span>
                    <code>{credential.issuedAt.toNumber()}</code>
                  </div>
                  <div className="cid-dash__timestamp">
                    <span>Expires At</span>
                    <code>{credential.expiresAt.toNumber()}</code>
                  </div>
                  <div className="cid-dash__timestamp">
                    <span>Last Verified</span>
                    <code>{credential.lastVerifiedAt.toNumber()}</code>
                  </div>
                </div>

                {credential.metadataUri && (
                  <div className="cid-dash__field">
                    <label>Metadata URI</label>
                    <a
                      href={credential.metadataUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cid-dash__link"
                    >
                      {credential.metadataUri}
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M9 3L3 9M9 3H5M9 3v4" />
                      </svg>
                    </a>
                  </div>
                )}
              </div>
            )}

            {activeView === 'vc' && (
              <div className="cid-dash__vc">
                {credential.verifiableCredential ? (
                  <>
                    <div className="cid-dash__vc-header">
                      <h3>W3C Verifiable Credential</h3>
                      <a
                        href="https://www.w3.org/TR/vc-data-model/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cid-dash__vc-link"
                      >
                        Learn more
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M9 3L3 9M9 3H5M9 3v4" />
                        </svg>
                      </a>
                    </div>

                    <div className="cid-dash__vc-fields">
                      <div className="cid-dash__field">
                        <label>Credential ID</label>
                        <div className="cid-dash__field-value cid-dash__field-value--mono cid-dash__field-value--small">
                          <span>{credential.verifiableCredential.id}</span>
                        </div>
                      </div>

                      <div className="cid-dash__field">
                        <label>Types</label>
                        <div className="cid-dash__vc-types">
                          {credential.verifiableCredential.type.map((t, i) => (
                            <span key={i} className="cid-dash__vc-type">{t}</span>
                          ))}
                        </div>
                      </div>

                      <div className="cid-dash__field">
                        <label>Issuer DID</label>
                        <div className="cid-dash__field-value cid-dash__field-value--mono cid-dash__field-value--small">
                          <span>
                            {typeof credential.verifiableCredential.issuer === 'string'
                              ? credential.verifiableCredential.issuer
                              : credential.verifiableCredential.issuer.id}
                          </span>
                        </div>
                      </div>

                      {credential.verifiableCredential.proof && (
                        <div className="cid-dash__field">
                          <label>Proof Type</label>
                          <span className="cid-dash__vc-proof">
                            {credential.verifiableCredential.proof.type}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="cid-dash__vc-json">
                      <div className="cid-dash__vc-json-header">
                        <span>Full JSON</span>
                        <button
                          className="cid-dash__copy-btn"
                          onClick={() => copyToClipboard(JSON.stringify(credential.verifiableCredential, null, 2), 'json')}
                        >
                          {copiedField === 'json' ? 'Copied!' : 'Copy'}
                        </button>
                      </div>
                      <pre>{JSON.stringify(credential.verifiableCredential, null, 2)}</pre>
                    </div>
                  </>
                ) : (
                  <div className="cid-dash__vc-empty">
                    <svg width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <rect x="8" y="8" width="32" height="32" rx="4" />
                      <path d="M16 20h16M16 28h10" />
                    </svg>
                    <h3>W3C VC Not Available</h3>
                    <p>The W3C Verifiable Credential metadata is not available for this credential.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Card Actions */}
          <div className="cid-dash__actions">
            <button className="cid-dash__action-btn cid-dash__action-btn--secondary" onClick={handleDownload}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 2v8m0 0l-3-3m3 3l3-3" />
                <path d="M2 12v2h12v-2" />
              </svg>
              Download
            </button>
            <button className="cid-dash__action-btn cid-dash__action-btn--primary" onClick={handleAddCredential}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 3v10M3 8h10" />
              </svg>
              Add New
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
