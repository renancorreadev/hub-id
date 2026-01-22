import { type Credential, CredentialType, CredentialStatus } from '../types'
import { clsx } from 'clsx'

interface CredentialCardProps {
  credential: Credential
  /** Show full details or compact view */
  variant?: 'compact' | 'detailed'
  /** Click handler */
  onClick?: () => void
  /** Selected state */
  selected?: boolean
  /** Show actions */
  showActions?: boolean
  /** Action handlers */
  onRefresh?: () => void
  onRevoke?: () => void
  onDownload?: () => void
  /** Custom class name */
  className?: string
}

const credentialTypeLabels: Record<CredentialType, string> = {
  [CredentialType.KycBasic]: 'Basic KYC',
  [CredentialType.KycFull]: 'Full KYC',
  [CredentialType.AccreditedInvestor]: 'Accredited Investor',
  [CredentialType.QualifiedPurchaser]: 'Qualified Purchaser',
  [CredentialType.BrazilianCpf]: 'CPF Verification',
  [CredentialType.BrazilianCnpj]: 'CNPJ Verification',
}

const credentialTypeIcons: Record<CredentialType, JSX.Element> = {
  [CredentialType.KycBasic]: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  [CredentialType.KycFull]: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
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
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  ),
  [CredentialType.BrazilianCpf]: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M7 8h10" />
      <path d="M7 12h6" />
      <circle cx="17" cy="16" r="2" />
    </svg>
  ),
  [CredentialType.BrazilianCnpj]: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9,22 9,12 15,12 15,22" />
    </svg>
  ),
}

const statusConfig: Record<CredentialStatus, { label: string; color: string; bgColor: string }> = {
  [CredentialStatus.Active]: { label: 'Active', color: '#10b981', bgColor: 'rgba(16, 185, 129, 0.1)' },
  [CredentialStatus.Expired]: { label: 'Expired', color: '#f59e0b', bgColor: 'rgba(245, 158, 11, 0.1)' },
  [CredentialStatus.Revoked]: { label: 'Revoked', color: '#ef4444', bgColor: 'rgba(239, 68, 68, 0.1)' },
  [CredentialStatus.Suspended]: { label: 'Suspended', color: '#6b7280', bgColor: 'rgba(107, 114, 128, 0.1)' },
}

export function CredentialCard({
  credential,
  variant = 'compact',
  onClick,
  selected = false,
  showActions = false,
  onRefresh,
  onRevoke,
  onDownload,
  className,
}: CredentialCardProps) {
  const status = statusConfig[credential.status]
  const typeLabel = credentialTypeLabels[credential.credentialType]
  const typeIcon = credentialTypeIcons[credential.credentialType]

  const issuedDate = new Date(credential.issuedAt.toNumber() * 1000)
  const expiresDate = new Date(credential.expiresAt.toNumber() * 1000)
  const now = new Date()
  const daysUntilExpiry = Math.ceil((expiresDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  const isExpiringSoon = daysUntilExpiry > 0 && daysUntilExpiry <= 30

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const truncateAddress = (address: string) => {
    if (address.length <= 12) return address
    return `${address.slice(0, 6)}...${address.slice(-4)}`
  }

  if (variant === 'compact') {
    return (
      <div
        className={clsx(
          'cid-credential-card',
          'cid-credential-card--compact',
          selected && 'cid-credential-card--selected',
          onClick && 'cid-credential-card--clickable',
          className
        )}
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
      >
        <div className="cid-credential-card__icon" style={{ color: status.color }}>
          {typeIcon}
        </div>
        <div className="cid-credential-card__content">
          <div className="cid-credential-card__header">
            <span className="cid-credential-card__type">{typeLabel}</span>
            <span
              className="cid-credential-card__status"
              style={{ color: status.color, backgroundColor: status.bgColor }}
            >
              {status.label}
            </span>
          </div>
          <div className="cid-credential-card__meta">
            <span>Issued: {formatDate(issuedDate)}</span>
            {isExpiringSoon && credential.status === CredentialStatus.Active && (
              <span className="cid-credential-card__warning">
                Expires in {daysUntilExpiry} days
              </span>
            )}
          </div>
        </div>
        {onClick && (
          <div className="cid-credential-card__arrow">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 12l4-4-4-4" />
            </svg>
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      className={clsx(
        'cid-credential-card',
        'cid-credential-card--detailed',
        selected && 'cid-credential-card--selected',
        className
      )}
    >
      <div className="cid-credential-card__header-detailed">
        <div className="cid-credential-card__icon-large" style={{ color: status.color }}>
          {typeIcon}
        </div>
        <div className="cid-credential-card__title-section">
          <h3 className="cid-credential-card__title">{typeLabel}</h3>
          <span
            className="cid-credential-card__status"
            style={{ color: status.color, backgroundColor: status.bgColor }}
          >
            {status.label}
          </span>
        </div>
      </div>

      <div className="cid-credential-card__body">
        <div className="cid-credential-card__field">
          <label>DID</label>
          <span className="cid-credential-card__did">{credential.did}</span>
        </div>

        <div className="cid-credential-card__row">
          <div className="cid-credential-card__field">
            <label>Holder</label>
            <span title={credential.holder.toBase58()}>
              {truncateAddress(credential.holder.toBase58())}
            </span>
          </div>
          <div className="cid-credential-card__field">
            <label>Issuer</label>
            <span title={credential.issuer.toBase58()}>
              {truncateAddress(credential.issuer.toBase58())}
            </span>
          </div>
        </div>

        <div className="cid-credential-card__row">
          <div className="cid-credential-card__field">
            <label>Issued</label>
            <span>{formatDate(issuedDate)}</span>
          </div>
          <div className="cid-credential-card__field">
            <label>Expires</label>
            <span className={isExpiringSoon ? 'cid-credential-card__warning' : ''}>
              {formatDate(expiresDate)}
              {isExpiringSoon && credential.status === CredentialStatus.Active && (
                <span className="cid-credential-card__expiry-badge">
                  {daysUntilExpiry}d
                </span>
              )}
            </span>
          </div>
        </div>

        {credential.metadataUri && (
          <div className="cid-credential-card__field">
            <label>Metadata URI</label>
            <a
              href={credential.metadataUri}
              target="_blank"
              rel="noopener noreferrer"
              className="cid-credential-card__link"
            >
              {truncateAddress(credential.metadataUri)}
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 3L3 9M9 3H5M9 3v4" />
              </svg>
            </a>
          </div>
        )}

        {credential.revocationReason && (
          <div className="cid-credential-card__field cid-credential-card__field--error">
            <label>Revocation Reason</label>
            <span>{credential.revocationReason}</span>
          </div>
        )}
      </div>

      {showActions && (
        <div className="cid-credential-card__actions">
          {onDownload && (
            <button className="cid-btn cid-btn--secondary cid-btn--sm" onClick={onDownload}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 2v8m0 0l-3-3m3 3l3-3" />
                <path d="M2 12v2h12v-2" />
              </svg>
              Download
            </button>
          )}
          {onRefresh && credential.status === CredentialStatus.Active && (
            <button className="cid-btn cid-btn--primary cid-btn--sm" onClick={onRefresh}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M2 8a6 6 0 0 1 10.32-4.15M14 8a6 6 0 0 1-10.32 4.15" />
                <path d="M12 2v2h2M4 12v2H2" />
              </svg>
              Refresh
            </button>
          )}
          {onRevoke && credential.status === CredentialStatus.Active && (
            <button className="cid-btn cid-btn--danger cid-btn--sm" onClick={onRevoke}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="8" cy="8" r="6" />
                <path d="M10 6L6 10M6 6l4 4" />
              </svg>
              Revoke
            </button>
          )}
        </div>
      )}
    </div>
  )
}
