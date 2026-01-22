import { useCredential } from '../context/CredentialContext'
import { clsx } from 'clsx'

interface CredentialButtonProps {
  /** Button variant */
  variant?: 'primary' | 'secondary' | 'ghost'
  /** Button size */
  size?: 'sm' | 'md' | 'lg'
  /** Custom class name */
  className?: string
  /** Show status badge */
  showStatus?: boolean
  /** Custom label */
  label?: string
}

/**
 * CredentialButton - Quick action button to open verification modal
 *
 * @example
 * ```tsx
 * <CredentialButton variant="primary" showStatus />
 * ```
 */
export function CredentialButton({
  variant = 'primary',
  size = 'md',
  className,
  showStatus = true,
  label,
}: CredentialButtonProps) {
  const { state, openModal } = useCredential()

  const getLabel = () => {
    if (label) return label
    if (state.loading) return 'Checking...'
    if (state.isVerified) return 'Verified'
    return 'Verify Identity'
  }

  const getStatusColor = () => {
    if (state.loading) return 'var(--cid-text-muted)'
    if (state.isVerified) return 'var(--cid-success)'
    return 'var(--cid-primary)'
  }

  return (
    <button
      className={clsx(
        'cid-button',
        `cid-button--${variant}`,
        `cid-button--${size}`,
        {
          'cid-button--verified': state.isVerified,
          'cid-button--loading': state.loading,
        },
        className
      )}
      onClick={openModal}
      disabled={state.loading}
    >
      {showStatus && (
        <span
          className="cid-button-status"
          style={{ backgroundColor: getStatusColor() }}
        />
      )}
      <svg
        width="18"
        height="18"
        viewBox="0 0 18 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M9 2L3 5v4c0 4.5 2.7 8.5 6 9.5 3.3-1 6-5 6-9.5V5L9 2z" />
        {state.isVerified && (
          <path
            d="M6 9l2 2 4-4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="cid-check-path"
          />
        )}
      </svg>
      <span>{getLabel()}</span>
    </button>
  )
}
