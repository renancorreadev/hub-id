/**
 * useVerifyCredential Hook
 *
 * A hook for dApps to verify if a wallet has a valid credential.
 * Works independently of the CredentialProvider - can be used standalone.
 *
 * @example
 * ```tsx
 * import { useVerifyCredential } from '@credential-id/react'
 *
 * function MyProtectedComponent() {
 *   const { connection } = useConnection()
 *   const { publicKey } = useWallet()
 *
 *   const { isValid, isLoading, credential, verify } = useVerifyCredential(
 *     connection,
 *     publicKey,
 *     { requiredType: CredentialType.KycBasic }
 *   )
 *
 *   if (isLoading) return <div>Verifying credential...</div>
 *   if (!isValid) return <div>KYC verification required</div>
 *
 *   return <div>Welcome, verified user!</div>
 * }
 * ```
 */

import { useState, useEffect, useCallback } from 'react'
import { PublicKey, type Connection } from '@solana/web3.js'
import {
  verifyWalletCredential,
  type OnChainCredentialData,
  type CredentialVerificationResult,
  CREDENTIAL_PROGRAM_ID,
  getDaysUntilExpiry,
  isExpiringSoon,
} from '../onchain'
import { CredentialType } from '../types'

export interface UseVerifyCredentialOptions {
  /** Required credential type */
  requiredType?: CredentialType
  /** Custom program ID */
  programId?: PublicKey
  /** Auto-verify on mount and wallet change */
  autoVerify?: boolean
  /** Refresh interval in milliseconds (0 = no auto refresh) */
  refreshInterval?: number
}

export interface UseVerifyCredentialResult {
  /** Whether the credential is valid */
  isValid: boolean
  /** Whether the credential exists on-chain */
  exists: boolean
  /** Whether verification is in progress */
  isLoading: boolean
  /** Error message if verification failed */
  error: string | null
  /** The credential data if found */
  credential: OnChainCredentialData | null
  /** Full verification result */
  result: CredentialVerificationResult | null
  /** Days until credential expires */
  daysUntilExpiry: number
  /** Whether credential is expiring soon (within 30 days) */
  expiringSoon: boolean
  /** Manually trigger verification */
  verify: () => Promise<CredentialVerificationResult>
  /** Clear the cached result */
  clear: () => void
}

export function useVerifyCredential(
  connection: Connection | null,
  wallet: PublicKey | string | null,
  options: UseVerifyCredentialOptions = {}
): UseVerifyCredentialResult {
  const {
    requiredType,
    programId = CREDENTIAL_PROGRAM_ID,
    autoVerify = true,
    refreshInterval = 0,
  } = options

  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<CredentialVerificationResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const verify = useCallback(async (): Promise<CredentialVerificationResult> => {
    if (!connection || !wallet) {
      const emptyResult: CredentialVerificationResult = {
        isValid: false,
        exists: false,
        credential: null,
        error: 'No connection or wallet provided',
      }
      setResult(emptyResult)
      return emptyResult
    }

    setIsLoading(true)
    setError(null)

    try {
      const verificationResult = await verifyWalletCredential(
        connection,
        wallet,
        requiredType,
        programId
      )
      setResult(verificationResult)

      if (verificationResult.error) {
        setError(verificationResult.error)
      }

      return verificationResult
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Verification failed'
      setError(errorMessage)
      const errorResult: CredentialVerificationResult = {
        isValid: false,
        exists: false,
        credential: null,
        error: errorMessage,
      }
      setResult(errorResult)
      return errorResult
    } finally {
      setIsLoading(false)
    }
  }, [connection, wallet, requiredType, programId])

  const clear = useCallback(() => {
    setResult(null)
    setError(null)
  }, [])

  // Auto-verify on mount and when wallet changes
  useEffect(() => {
    if (autoVerify && connection && wallet) {
      verify()
    } else if (!wallet) {
      clear()
    }
  }, [autoVerify, connection, wallet, verify, clear])

  // Set up refresh interval
  useEffect(() => {
    if (refreshInterval > 0 && connection && wallet) {
      const interval = setInterval(() => {
        verify()
      }, refreshInterval)
      return () => clearInterval(interval)
    }
  }, [refreshInterval, connection, wallet, verify])

  const credential = result?.credential ?? null
  const daysUntilExpiry = getDaysUntilExpiry(credential)
  const expiringSoon = isExpiringSoon(credential)

  return {
    isValid: result?.isValid ?? false,
    exists: result?.exists ?? false,
    isLoading,
    error,
    credential,
    result,
    daysUntilExpiry,
    expiringSoon,
    verify,
    clear,
  }
}

/**
 * useMultiWalletVerification Hook
 *
 * Verify credentials for multiple wallets at once.
 * Useful for batch operations or displaying multiple user credentials.
 *
 * @example
 * ```tsx
 * const { results, isLoading, verifyAll } = useMultiWalletVerification(
 *   connection,
 *   [wallet1, wallet2, wallet3]
 * )
 *
 * // results is a Map<string, CredentialVerificationResult>
 * results.get(wallet1.toBase58())?.isValid
 * ```
 */
export interface UseMultiWalletVerificationResult {
  /** Verification results mapped by wallet address */
  results: Map<string, CredentialVerificationResult>
  /** Whether any verification is in progress */
  isLoading: boolean
  /** Verify all wallets */
  verifyAll: () => Promise<Map<string, CredentialVerificationResult>>
  /** Get result for a specific wallet */
  getResult: (wallet: PublicKey | string) => CredentialVerificationResult | undefined
  /** Check if a specific wallet is valid */
  isWalletValid: (wallet: PublicKey | string) => boolean
}

export function useMultiWalletVerification(
  connection: Connection | null,
  wallets: (PublicKey | string)[],
  options: UseVerifyCredentialOptions = {}
): UseMultiWalletVerificationResult {
  const { requiredType, programId = CREDENTIAL_PROGRAM_ID } = options

  const [isLoading, setIsLoading] = useState(false)
  const [results, setResults] = useState<Map<string, CredentialVerificationResult>>(new Map())

  const verifyAll = useCallback(async () => {
    if (!connection || wallets.length === 0) {
      return new Map()
    }

    setIsLoading(true)

    try {
      const verificationPromises = wallets.map(async (wallet) => {
        const address = typeof wallet === 'string' ? wallet : wallet.toBase58()
        const result = await verifyWalletCredential(connection, wallet, requiredType, programId)
        return { address, result }
      })

      const verificationResults = await Promise.all(verificationPromises)
      const newResults = new Map<string, CredentialVerificationResult>()

      for (const { address, result } of verificationResults) {
        newResults.set(address, result)
      }

      setResults(newResults)
      return newResults
    } finally {
      setIsLoading(false)
    }
  }, [connection, wallets, requiredType, programId])

  const getResult = useCallback(
    (wallet: PublicKey | string) => {
      const address = typeof wallet === 'string' ? wallet : wallet.toBase58()
      return results.get(address)
    },
    [results]
  )

  const isWalletValid = useCallback(
    (wallet: PublicKey | string) => {
      return getResult(wallet)?.isValid ?? false
    },
    [getResult]
  )

  // Auto-verify when wallets change
  useEffect(() => {
    if (connection && wallets.length > 0) {
      verifyAll()
    }
  }, [connection, wallets.length]) // eslint-disable-line react-hooks/exhaustive-deps

  return {
    results,
    isLoading,
    verifyAll,
    getResult,
    isWalletValid,
  }
}
