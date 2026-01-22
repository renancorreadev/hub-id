import { useCallback, useState } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { PublicKey } from '@solana/web3.js'
import type { NetworkStatus, AdminActionResult, CredentialIssuer } from '../types'

interface UseNetworkAdminOptions {
  programId?: string
  apiEndpoint?: string
}

interface UseNetworkAdminReturn {
  // State
  networkStatus: NetworkStatus | null
  issuers: CredentialIssuer[]
  loading: boolean
  error: string | null
  isAdmin: boolean

  // Actions
  fetchNetworkStatus: () => Promise<void>
  fetchIssuers: () => Promise<void>
  setNetworkActive: (isActive: boolean) => Promise<AdminActionResult>
  setIssuerActive: (issuerAuthority: string, isActive: boolean) => Promise<AdminActionResult>
  closeCredential: (holderAddress: string) => Promise<AdminActionResult>
  checkIsAdmin: () => Promise<boolean>
}

export function useNetworkAdmin(options: UseNetworkAdminOptions = {}): UseNetworkAdminReturn {
  const wallet = useWallet()

  const [networkStatus, setNetworkStatus] = useState<NetworkStatus | null>(null)
  const [issuers, setIssuers] = useState<CredentialIssuer[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)

  const fetchNetworkStatus = useCallback(async () => {
    if (!options.apiEndpoint) {
      setError('API endpoint not configured')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`${options.apiEndpoint}/api/network/info`)
      if (!response.ok) {
        throw new Error('Failed to fetch network status')
      }

      const data = await response.json()
      if (data.success && data.network) {
        setNetworkStatus({
          isActive: data.network.isActive,
          admin: data.network.admin,
          name: data.network.name,
          totalCredentials: parseInt(data.network.totalCredentialsIssued),
          activeCredentials: parseInt(data.network.activeCredentials),
          totalIssuers: parseInt(data.network.totalIssuers),
        })
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [options.apiEndpoint])

  const fetchIssuers = useCallback(async () => {
    if (!options.apiEndpoint) {
      setError('API endpoint not configured')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`${options.apiEndpoint}/api/network/issuers`)
      if (!response.ok) {
        throw new Error('Failed to fetch issuers')
      }

      const data = await response.json()
      if (data.success && data.issuers) {
        setIssuers(
          data.issuers.map((issuer: any) => ({
            authority: new PublicKey(issuer.authority),
            name: issuer.name,
            uri: issuer.uri,
            isActive: issuer.isActive,
            canIssueKyc: issuer.canIssueKyc,
            canIssueAccredited: issuer.canIssueAccredited,
            credentialsIssued: parseInt(issuer.credentialsIssued),
            activeCredentials: parseInt(issuer.activeCredentials),
            revokedCredentials: parseInt(issuer.revokedCredentials),
            bump: 0,
          }))
        )
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [options.apiEndpoint])

  const checkIsAdmin = useCallback(async (): Promise<boolean> => {
    if (!wallet.publicKey || !options.apiEndpoint) {
      setIsAdmin(false)
      return false
    }

    try {
      const response = await fetch(
        `${options.apiEndpoint}/api/network/admin/check/${wallet.publicKey.toBase58()}`
      )
      if (response.ok) {
        const data = await response.json()
        setIsAdmin(data.isAdmin)
        return data.isAdmin
      }
      setIsAdmin(false)
      return false
    } catch {
      setIsAdmin(false)
      return false
    }
  }, [wallet.publicKey, options.apiEndpoint])

  const setNetworkActive = useCallback(
    async (isActive: boolean): Promise<AdminActionResult> => {
      if (!options.apiEndpoint) {
        return { success: false, error: 'API endpoint not configured' }
      }

      if (!wallet.publicKey) {
        return { success: false, error: 'Wallet not connected' }
      }

      try {
        const response = await fetch(`${options.apiEndpoint}/api/network/set-active`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Wallet-Address': wallet.publicKey.toBase58(),
          },
          body: JSON.stringify({ isActive }),
        })

        const data = await response.json()

        if (!response.ok) {
          return { success: false, error: data.error || 'Failed to update network status' }
        }

        // Refresh network status
        await fetchNetworkStatus()

        return { success: true, signature: data.signature }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error'
        return { success: false, error: message }
      }
    },
    [wallet.publicKey, options.apiEndpoint, fetchNetworkStatus]
  )

  const setIssuerActive = useCallback(
    async (issuerAuthority: string, isActive: boolean): Promise<AdminActionResult> => {
      if (!options.apiEndpoint) {
        return { success: false, error: 'API endpoint not configured' }
      }

      if (!wallet.publicKey) {
        return { success: false, error: 'Wallet not connected' }
      }

      try {
        const response = await fetch(
          `${options.apiEndpoint}/api/network/issuers/${issuerAuthority}/set-active`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Wallet-Address': wallet.publicKey.toBase58(),
            },
            body: JSON.stringify({ isActive }),
          }
        )

        const data = await response.json()

        if (!response.ok) {
          return { success: false, error: data.error || 'Failed to update issuer status' }
        }

        // Refresh issuers list
        await fetchIssuers()

        return { success: true, signature: data.signature }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error'
        return { success: false, error: message }
      }
    },
    [wallet.publicKey, options.apiEndpoint, fetchIssuers]
  )

  const closeCredential = useCallback(
    async (holderAddress: string): Promise<AdminActionResult> => {
      if (!options.apiEndpoint) {
        return { success: false, error: 'API endpoint not configured' }
      }

      if (!wallet.publicKey) {
        return { success: false, error: 'Wallet not connected' }
      }

      try {
        const response = await fetch(
          `${options.apiEndpoint}/api/network/credentials/${holderAddress}/close`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Wallet-Address': wallet.publicKey.toBase58(),
            },
          }
        )

        const data = await response.json()

        if (!response.ok) {
          return { success: false, error: data.error || 'Failed to close credential' }
        }

        return { success: true, signature: data.signature }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error'
        return { success: false, error: message }
      }
    },
    [wallet.publicKey, options.apiEndpoint]
  )

  return {
    networkStatus,
    issuers,
    loading,
    error,
    isAdmin,
    fetchNetworkStatus,
    fetchIssuers,
    setNetworkActive,
    setIssuerActive,
    closeCredential,
    checkIsAdmin,
  }
}
