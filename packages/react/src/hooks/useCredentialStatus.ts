import { useMemo } from 'react'
import { useCredential } from '../context/CredentialContext'
import { CredentialStatus, type CredentialType } from '../types'

interface CredentialStatusInfo {
  /** Is the credential valid and active */
  isValid: boolean
  /** Is currently loading */
  isLoading: boolean
  /** Has any credential (valid or not) */
  hasCredential: boolean
  /** Is credential expired */
  isExpired: boolean
  /** Is credential revoked */
  isRevoked: boolean
  /** Is credential suspended */
  isSuspended: boolean
  /** Time until expiration in milliseconds (null if no credential or already expired) */
  timeUntilExpiry: number | null
  /** Human readable expiry string */
  expiryString: string | null
  /** DID of the credential holder */
  did: string | null
  /** Credential type */
  credentialType: CredentialType | null
}

/**
 * useCredentialStatus - Hook for checking credential status
 *
 * @example
 * ```tsx
 * const { isValid, isExpired, timeUntilExpiry } = useCredentialStatus()
 *
 * if (!isValid) {
 *   return <PleaseVerify />
 * }
 * ```
 */
export function useCredentialStatus(): CredentialStatusInfo {
  const { state } = useCredential()

  return useMemo(() => {
    const credential = state.credential
    const now = Date.now()

    if (!credential) {
      return {
        isValid: false,
        isLoading: state.loading,
        hasCredential: false,
        isExpired: false,
        isRevoked: false,
        isSuspended: false,
        timeUntilExpiry: null,
        expiryString: null,
        did: null,
        credentialType: null,
      }
    }

    const expiresAtMs = credential.expiresAt.toNumber() * 1000
    const isExpired = expiresAtMs < now
    const timeUntilExpiry = isExpired ? null : expiresAtMs - now

    const formatExpiry = () => {
      if (isExpired) return 'Expired'
      if (!timeUntilExpiry) return null

      const days = Math.floor(timeUntilExpiry / (1000 * 60 * 60 * 24))
      const hours = Math.floor((timeUntilExpiry % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))

      if (days > 30) {
        return `${Math.floor(days / 30)} months`
      }
      if (days > 0) {
        return `${days} days`
      }
      if (hours > 0) {
        return `${hours} hours`
      }
      return 'Less than 1 hour'
    }

    return {
      isValid: state.isVerified,
      isLoading: state.loading,
      hasCredential: true,
      isExpired,
      isRevoked: credential.status === CredentialStatus.Revoked,
      isSuspended: credential.status === CredentialStatus.Suspended,
      timeUntilExpiry,
      expiryString: formatExpiry(),
      did: credential.did,
      credentialType: credential.credentialType,
    }
  }, [state])
}

/**
 * useRequireCredential - Hook that throws if no valid credential
 *
 * Use with React Suspense boundaries for clean error handling
 *
 * @example
 * ```tsx
 * function ProtectedContent() {
 *   const credential = useRequireCredential()
 *   // credential is guaranteed to exist here
 *   return <div>Welcome, {credential.did}</div>
 * }
 * ```
 */
export function useRequireCredential(requiredType?: CredentialType) {
  const { state, hasValidCredential, openModal } = useCredential()

  if (state.loading) {
    throw new Promise(() => {}) // Suspend while loading
  }

  if (!hasValidCredential(requiredType)) {
    openModal()
    throw new Error('Valid credential required')
  }

  return state.credential!
}
