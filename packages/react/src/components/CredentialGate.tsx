import type { ReactNode } from 'react'
import { useCredential } from '../context/CredentialContext'
import { type CredentialType } from '../types'

interface CredentialGateProps {
  /** Content to render when credential is valid */
  children: ReactNode
  /** Required credential type (optional - any valid credential works if not specified) */
  requiredType?: CredentialType
  /** Custom fallback UI when not verified */
  fallback?: ReactNode
  /** Show loading state while checking */
  showLoading?: boolean
  /** Custom loading component */
  loadingComponent?: ReactNode
}

/**
 * CredentialGate - Protect content that requires verified credentials
 *
 * @example
 * ```tsx
 * <CredentialGate requiredType={CredentialType.KycBasic}>
 *   <ProtectedContent />
 * </CredentialGate>
 * ```
 */
export function CredentialGate({
  children,
  requiredType,
  fallback,
  showLoading = true,
  loadingComponent,
}: CredentialGateProps) {
  const { state, hasValidCredential, openModal } = useCredential()

  // Loading state
  if (state.loading && showLoading) {
    if (loadingComponent) {
      return <>{loadingComponent}</>
    }

    return (
      <div className="cid-gate-loading">
        <div className="cid-gate-spinner" />
        <p>Checking credentials...</p>
      </div>
    )
  }

  // Not verified - show fallback or default gate UI
  if (!hasValidCredential(requiredType)) {
    if (fallback) {
      return <>{fallback}</>
    }

    return (
      <div className="cid-gate cid-slide-up">
        <div className="cid-gate-icon">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <circle
              cx="24"
              cy="24"
              r="20"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="4 4"
            />
            <path
              d="M24 14v8M24 26v2"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <h3 className="cid-gate-title">Verification Required</h3>
        <p className="cid-gate-description">
          You need to verify your identity to access this content.
        </p>
        <button
          className="cid-gate-btn"
          onClick={openModal}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M10 2L3 6v5c0 5 3 9.5 7 10.5 4-1 7-5.5 7-10.5V6l-7-4z" />
            <path d="M7 10l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Start Verification
        </button>
      </div>
    )
  }

  // Verified - render children
  return <>{children}</>
}

/**
 * CredentialRequired - Higher-order component version
 *
 * @example
 * ```tsx
 * const ProtectedPage = withCredentialRequired(MyPage, {
 *   requiredType: CredentialType.KycBasic,
 * })
 * ```
 */
export function withCredentialRequired<P extends object>(
  Component: React.ComponentType<P>,
  options?: {
    requiredType?: CredentialType
    fallback?: ReactNode
  }
) {
  return function CredentialRequiredWrapper(props: P) {
    return (
      <CredentialGate requiredType={options?.requiredType} fallback={options?.fallback}>
        <Component {...props} />
      </CredentialGate>
    )
  }
}
