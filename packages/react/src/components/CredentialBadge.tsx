import { useCredential } from '../context/CredentialContext'
import { CredentialType, CredentialStatus } from '../types'
import { clsx } from 'clsx'

interface CredentialBadgeProps {
  /** Badge size */
  size?: 'sm' | 'md' | 'lg'
  /** Show credential type */
  showType?: boolean
  /** Show expiration */
  showExpiry?: boolean
  /** Custom class name */
  className?: string
  /** Compact mode - just the icon and status */
  compact?: boolean
}

/**
 * CredentialBadge - Display credential status badge
 *
 * @example
 * ```tsx
 * <CredentialBadge showType showExpiry />
 * ```
 */
export function CredentialBadge({
  size = 'md',
  showType = false,
  showExpiry = false,
  className,
  compact = false,
}: CredentialBadgeProps) {
  const { state } = useCredential()

  const getStatusLabel = () => {
    if (state.loading) return 'Checking...'
    if (!state.credential) return 'Not Verified'
    if (state.credential.status === CredentialStatus.Revoked) return 'Revoked'
    if (state.credential.status === CredentialStatus.Expired) return 'Expired'
    if (state.credential.status === CredentialStatus.Suspended) return 'Suspended'
    if (state.isVerified) return 'Verified'
    return 'Invalid'
  }

  const getStatusVariant = (): 'success' | 'warning' | 'error' | 'neutral' => {
    if (state.loading) return 'neutral'
    if (!state.credential) return 'neutral'
    if (state.isVerified) return 'success'
    if (state.credential.status === CredentialStatus.Expired) return 'warning'
    return 'error'
  }

  const getTypeLabel = (type: CredentialType) => {
    const labels: Record<CredentialType, string> = {
      [CredentialType.KycBasic]: 'Basic KYC',
      [CredentialType.KycFull]: 'Full KYC',
      [CredentialType.AccreditedInvestor]: 'Accredited',
      [CredentialType.QualifiedPurchaser]: 'Qualified',
      [CredentialType.BrazilianCpf]: 'CPF',
      [CredentialType.BrazilianCnpj]: 'CNPJ',
    }
    return labels[type] || type
  }

  const variant = getStatusVariant()

  if (compact) {
    return (
      <div
        className={clsx('cid-badge-compact', `cid-badge--${variant}`, `cid-badge--${size}`, 'cid-fade-in', className)}
      >
        <span className="cid-badge-dot" />
        {state.isVerified && (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M2.5 6l2.5 2.5 4.5-4.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
    )
  }

  return (
    <div
      className={clsx('cid-badge', `cid-badge--${variant}`, `cid-badge--${size}`, 'cid-fade-in', className)}
    >
      <span className="cid-badge-dot" />
      <span className="cid-badge-label">{getStatusLabel()}</span>

      {showType && state.credential && (
        <span className="cid-badge-type">
          {getTypeLabel(state.credential.credentialType)}
        </span>
      )}

      {showExpiry && state.credential && state.isVerified && (
        <span className="cid-badge-expiry">
          Expires {new Date(state.credential.expiresAt.toNumber() * 1000).toLocaleDateString()}
        </span>
      )}
    </div>
  )
}
