import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from 'react'
import { PublicKey, type Connection } from '@solana/web3.js'
import {
  fetchCredentialOnChain,
  type OnChainCredentialData,
} from '../onchain'

// Simple BN-like class for browser compatibility
// The @coral-xyz/anchor BN doesn't bundle well for browsers
class SimpleBN {
  private value: number

  constructor(val: number | string) {
    this.value = typeof val === 'string' ? parseInt(val, 10) : val
  }

  toNumber(): number {
    return this.value
  }

  toString(): string {
    return this.value.toString()
  }
}
import {
  type Credential,
  type CredentialState,
  type CredentialIDConfig,
  type VerificationStep,
  type KYCSessionData,
  type VerifiableCredential,
  type DIDDocument,
  CredentialType,
  CredentialStatus,
  createSolanaDID,
} from '../types'

// Default Program ID
const DEFAULT_PROGRAM_ID = new PublicKey('FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt')

// Wallet interface that matches @solana/wallet-adapter-react
interface WalletContextState {
  publicKey: PublicKey | null
  connected: boolean
  connecting: boolean
  disconnecting: boolean
  wallet: {
    adapter: {
      name: string
      icon?: string
    }
  } | null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  signTransaction?: (transaction: any) => Promise<any>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  signAllTransactions?: (transactions: any[]) => Promise<any[]>
}

interface VCData {
  verifiableCredential?: VerifiableCredential
  didDocument?: DIDDocument
  credentialPDA?: string
  signature?: string
}

// KYC Form data interface
export interface KYCFormData {
  fullName?: string
  cpf?: string
  cnpj?: string
  dateOfBirth?: string
  country?: string
  documentType?: string
  documentNumber?: string
  annualIncome?: number
  netWorth?: number
}

// KYC Session result with W3C VC
export interface KYCSessionResult {
  success: boolean
  credential?: Credential
  verifiableCredential?: VerifiableCredential
  didDocument?: DIDDocument
  credentialPDA?: string
  signature?: string
  holderDid?: string
  error?: string
}

interface CredentialContextType {
  state: CredentialState
  config: CredentialIDConfig
  kycSession: KYCSessionData | null
  // Wallet info from provider
  wallet: WalletContextState | null
  // Actions
  fetchCredential: () => Promise<Credential | null>
  fetchCredentialWithVC: (vcData: VCData) => Promise<Credential | null>
  verifyCredential: () => Promise<boolean>
  startKYCSession: (email: string) => Promise<void>
  submitVerificationCode: (code: string) => Promise<void>
  cancelKYCSession: () => void
  // New KYC flow functions
  createKYCSession: (credentialType: CredentialType) => Promise<string | null>
  updateKYCSessionData: (sessionId: string, data: KYCFormData) => Promise<boolean>
  submitKYCSession: (sessionId: string) => Promise<KYCSessionResult>
  // Queries
  hasValidCredential: (type?: CredentialType) => boolean
  getCredentialDID: () => string | null
  // Modal
  openModal: () => void
  closeModal: () => void
  isModalOpen: boolean
  // Step management
  setStep: (step: VerificationStep) => void
}

const defaultState: CredentialState = {
  credential: null,
  loading: false,
  error: null,
  isVerified: false,
  currentStep: 'connect',
}

const CredentialContext = createContext<CredentialContextType | undefined>(undefined)

interface CredentialProviderProps {
  children: ReactNode
  config: CredentialIDConfig
  /** Wallet state from useWallet() - pass this from the parent app */
  wallet: WalletContextState
  /** Connection from useConnection() - pass this from the parent app */
  connection: Connection
}

export function CredentialProvider({ children, config, wallet, connection }: CredentialProviderProps) {
  const [state, setState] = useState<CredentialState>(defaultState)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [kycSession, setKycSession] = useState<KYCSessionData | null>(null)

  // Ref to prevent concurrent fetches
  const fetchInProgressRef = useRef(false)
  const lastFetchWalletRef = useRef<string | null>(null)

  const programId = config.programId ? new PublicKey(config.programId) : DEFAULT_PROGRAM_ID

  // Fetch credential from blockchain using our own decoder (no Anchor/BN dependency)
  const fetchCredential = useCallback(async (): Promise<Credential | null> => {
    if (!wallet.publicKey) {
      setState((prev) => ({ ...prev, error: 'Wallet not connected', currentStep: 'connect' }))
      return null
    }

    const walletKey = wallet.publicKey.toBase58()

    // Prevent concurrent fetches for the same wallet
    if (fetchInProgressRef.current && lastFetchWalletRef.current === walletKey) {
      console.log('Fetch already in progress, skipping duplicate request')
      return state.credential
    }

    fetchInProgressRef.current = true
    lastFetchWalletRef.current = walletKey

    setState((prev) => ({ ...prev, loading: true, error: null, currentStep: 'checking' }))

    try {
      // Use our own on-chain fetch function that doesn't depend on Anchor/BN
      const onChainCredential = await fetchCredentialOnChain(connection, wallet.publicKey, programId)

      if (onChainCredential) {
        // Found credential on-chain - try to fetch VC data from API
        let vcData: VCData | undefined

        if (config.apiEndpoint) {
          try {
            // Try to fetch the W3C VC from the API
            const vcResponse = await fetch(
              `${config.apiEndpoint}/api/credentials/${wallet.publicKey.toBase58()}/vc`
            )
            if (vcResponse.ok) {
              const vcResult = await vcResponse.json()
              if (vcResult.success) {
                vcData = {
                  verifiableCredential: vcResult.verifiableCredential,
                  didDocument: vcResult.didDocument,
                  credentialPDA: vcResult.credentialPDA,
                  signature: vcResult.signature,
                }
              }
            }
          } catch (vcError) {
            // VC fetch failed, continue without it
            console.log('VC fetch failed, using on-chain data only')
          }
        }

        // Map with VC data if available
        const credential = mapOnChainToCredential(onChainCredential, wallet.publicKey, config.network, vcData)
        const now = Math.floor(Date.now() / 1000)
        const isActive =
          credential.status === CredentialStatus.Active &&
          credential.expiresAt.toNumber() > now

        setState({
          credential,
          loading: false,
          error: null,
          isVerified: isActive,
          currentStep: isActive ? 'success' : 'identity',
        })

        if (isActive && config.onSuccess) {
          config.onSuccess(credential)
        }

        fetchInProgressRef.current = false
        return credential
      }

      // No credential on-chain, try API fallback if configured
      if (config.apiEndpoint) {
        const response = await fetch(
          `${config.apiEndpoint}/api/credentials/${wallet.publicKey.toBase58()}`
        )
        if (response.ok) {
          const data = await response.json()
          if (data.success && data.credential) {
            // Include VC data from API response if available
            const vcData: VCData | undefined = data.verifiableCredential
              ? {
                  verifiableCredential: data.verifiableCredential,
                  didDocument: data.didDocument,
                  credentialPDA: data.credential.publicKey,
                }
              : undefined

            const credential = mapApiCredential(data.credential, wallet.publicKey, config.network, vcData)
            const now = Math.floor(Date.now() / 1000)
            const isActive =
              credential.status === CredentialStatus.Active &&
              credential.expiresAt.toNumber() > now

            setState({
              credential,
              loading: false,
              error: null,
              isVerified: isActive,
              currentStep: isActive ? 'success' : 'identity',
            })

            if (isActive && config.onSuccess) {
              config.onSuccess(credential)
            }

            fetchInProgressRef.current = false
            return credential
          }
        }
      }

      // No credential found anywhere
      setState({
        credential: null,
        loading: false,
        error: null,
        isVerified: false,
        currentStep: 'identity',
      })
      fetchInProgressRef.current = false
      return null
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch credential'
      setState((prev) => ({
        ...prev,
        loading: false,
        error: errorMessage,
        currentStep: 'error',
      }))

      if (config.onError && error instanceof Error) {
        config.onError(error)
      }

      fetchInProgressRef.current = false
      return null
    }
  }, [wallet.publicKey, connection, programId, config, state.credential])

  // Fetch credential with VC data (used after issuing from Modal)
  const fetchCredentialWithVC = useCallback(async (vcData: VCData): Promise<Credential | null> => {
    if (!wallet.publicKey) {
      setState((prev) => ({ ...prev, error: 'Wallet not connected', currentStep: 'connect' }))
      return null
    }

    setState((prev) => ({ ...prev, loading: true, error: null, currentStep: 'checking' }))

    try {
      // Use our own on-chain fetch function
      const onChainCredential = await fetchCredentialOnChain(connection, wallet.publicKey, programId)

      if (onChainCredential) {
        // Found credential on-chain - map it with VC data
        const credential = mapOnChainToCredential(onChainCredential, wallet.publicKey, config.network, vcData)
        const now = Math.floor(Date.now() / 1000)
        const isActive =
          credential.status === CredentialStatus.Active &&
          credential.expiresAt.toNumber() > now

        setState({
          credential,
          loading: false,
          error: null,
          isVerified: isActive,
          currentStep: isActive ? 'success' : 'identity',
        })

        if (isActive && config.onSuccess) {
          config.onSuccess(credential)
        }

        return credential
      }

      // No credential on-chain yet, but we have VC data from API
      // Create a placeholder credential with the VC data
      if (vcData.verifiableCredential) {
        setState((prev) => ({
          ...prev,
          loading: false,
          error: null,
          currentStep: 'success',
        }))
      }

      return null
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch credential'
      setState((prev) => ({
        ...prev,
        loading: false,
        error: errorMessage,
        currentStep: 'error',
      }))

      if (config.onError && error instanceof Error) {
        config.onError(error)
      }

      return null
    }
  }, [wallet.publicKey, connection, programId, config])

  // Verify credential on-chain (re-fetches and validates)
  const verifyCredential = useCallback(async (): Promise<boolean> => {
    if (!wallet.publicKey || !state.credential) {
      return false
    }

    try {
      // Use API verification if available
      if (config.apiEndpoint) {
        const response = await fetch(`${config.apiEndpoint}/api/credentials/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userWallet: wallet.publicKey.toBase58(),
            requiredType: config.requiredCredentialType,
          }),
        })

        if (response.ok) {
          const data = await response.json()
          if (data.success && data.isValid) {
            await fetchCredential()
            return true
          }
        }
      }

      // Fallback: re-fetch credential and check status
      const credential = await fetchCredential()
      if (credential) {
        const now = Math.floor(Date.now() / 1000)
        return credential.status === CredentialStatus.Active && credential.expiresAt.toNumber() > now
      }

      return false
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Verification failed'
      setState((prev) => ({ ...prev, error: errorMessage }))
      return false
    }
  }, [wallet.publicKey, state.credential, fetchCredential, config])

  // Start KYC session
  const startKYCSession = useCallback(
    async (email: string) => {
      if (!wallet.publicKey) {
        throw new Error('Wallet not connected')
      }

      setState((prev) => ({ ...prev, loading: true, currentStep: 'processing' }))

      try {
        if (!config.apiEndpoint) {
          throw new Error('API endpoint not configured')
        }

        const response = await fetch(`${config.apiEndpoint}/api/kyc/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            walletAddress: wallet.publicKey.toBase58(),
            credentialType: config.requiredCredentialType || CredentialType.KycBasic,
          }),
        })

        if (!response.ok) {
          throw new Error('Failed to create KYC session')
        }

        const session = await response.json()

        setKycSession({
          sessionId: session.sessionId,
          email,
          status: 'in_progress',
        })

        setState((prev) => ({ ...prev, loading: false, currentStep: 'identity' }))
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to start KYC'
        setState((prev) => ({
          ...prev,
          loading: false,
          error: errorMessage,
          currentStep: 'error',
        }))
        throw error
      }
    },
    [wallet.publicKey, config]
  )

  // Submit verification code
  const submitVerificationCode = useCallback(
    async (code: string) => {
      if (!kycSession?.sessionId) {
        throw new Error('No active KYC session')
      }

      setState((prev) => ({ ...prev, loading: true, currentStep: 'issuing' }))

      try {
        if (!config.apiEndpoint) {
          throw new Error('API endpoint not configured')
        }

        // Update session with verification code
        await fetch(`${config.apiEndpoint}/api/kyc/session/${kycSession.sessionId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ verificationCode: code }),
        })

        // Submit for verification
        const response = await fetch(
          `${config.apiEndpoint}/api/kyc/session/${kycSession.sessionId}/submit`,
          {
            method: 'POST',
          }
        )

        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error || 'Verification failed')
        }

        setKycSession((prev) => (prev ? { ...prev, status: 'completed' } : null))

        // Fetch the newly issued credential
        await fetchCredential()

        setState((prev) => ({ ...prev, loading: false, currentStep: 'success' }))
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Verification failed'
        setState((prev) => ({
          ...prev,
          loading: false,
          error: errorMessage,
          currentStep: 'error',
        }))
        throw error
      }
    },
    [kycSession, config, fetchCredential]
  )

  // Cancel KYC session
  const cancelKYCSession = useCallback(() => {
    setKycSession(null)
    setState((prev) => ({ ...prev, currentStep: 'identity', error: null }))
  }, [])

  // Create a new KYC session (returns sessionId)
  const createKYCSession = useCallback(
    async (credentialType: CredentialType): Promise<string | null> => {
      if (!wallet.publicKey) {
        setState((prev) => ({ ...prev, error: 'Wallet not connected' }))
        return null
      }

      if (!config.apiEndpoint) {
        setState((prev) => ({ ...prev, error: 'API endpoint not configured' }))
        return null
      }

      setState((prev) => ({ ...prev, loading: true, error: null }))

      try {
        const response = await fetch(`${config.apiEndpoint}/api/kyc/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            walletAddress: wallet.publicKey.toBase58(),
            credentialType,
          }),
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || 'Failed to create KYC session')
        }

        const session = await response.json()

        setKycSession({
          sessionId: session.sessionId,
          status: 'pending',
        })

        setState((prev) => ({ ...prev, loading: false, currentStep: 'identity' }))
        return session.sessionId
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to create session'
        setState((prev) => ({ ...prev, loading: false, error: errorMessage }))
        return null
      }
    },
    [wallet.publicKey, config.apiEndpoint]
  )

  // Update KYC session data (CPF, name, etc)
  const updateKYCSessionData = useCallback(
    async (sessionId: string, data: KYCFormData): Promise<boolean> => {
      if (!config.apiEndpoint) {
        setState((prev) => ({ ...prev, error: 'API endpoint not configured' }))
        return false
      }

      setState((prev) => ({ ...prev, loading: true, error: null }))

      try {
        const response = await fetch(`${config.apiEndpoint}/api/kyc/session/${sessionId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || 'Failed to update session data')
        }

        setKycSession((prev) => prev ? { ...prev, status: 'in_progress' } : null)
        setState((prev) => ({ ...prev, loading: false }))
        return true
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to update session'
        setState((prev) => ({ ...prev, loading: false, error: errorMessage }))
        return false
      }
    },
    [config.apiEndpoint]
  )

  // Submit KYC session for verification and credential issuance
  const submitKYCSession = useCallback(
    async (sessionId: string): Promise<KYCSessionResult> => {
      if (!config.apiEndpoint) {
        return { success: false, error: 'API endpoint not configured' }
      }

      setState((prev) => ({ ...prev, loading: true, error: null, currentStep: 'issuing' }))

      try {
        const response = await fetch(`${config.apiEndpoint}/api/kyc/session/${sessionId}/submit`, {
          method: 'POST',
        })

        const result = await response.json()

        if (!response.ok || !result.success) {
          throw new Error(result.error || result.session?.verificationResult?.reason || 'Verification failed')
        }

        const session = result.session
        const verificationResult = session?.verificationResult

        if (!verificationResult?.passed) {
          throw new Error(verificationResult?.reason || 'Verification failed')
        }

        setKycSession((prev) => prev ? { ...prev, status: 'completed' } : null)

        // Fetch the credential with VC data
        if (verificationResult.verifiableCredential) {
          await fetchCredentialWithVC({
            verifiableCredential: verificationResult.verifiableCredential,
            didDocument: verificationResult.didDocument,
            credentialPDA: verificationResult.credentialPDA,
            signature: verificationResult.credentialSignature,
          })
        } else {
          await fetchCredential()
        }

        setState((prev) => ({ ...prev, loading: false, currentStep: 'success' }))

        return {
          success: true,
          verifiableCredential: verificationResult.verifiableCredential,
          didDocument: verificationResult.didDocument,
          credentialPDA: verificationResult.credentialPDA,
          signature: verificationResult.credentialSignature,
          holderDid: verificationResult.holderDid,
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Verification failed'
        setState((prev) => ({ ...prev, loading: false, error: errorMessage, currentStep: 'error' }))
        return { success: false, error: errorMessage }
      }
    },
    [config.apiEndpoint, fetchCredential, fetchCredentialWithVC]
  )

  // Check if credential is valid
  const hasValidCredential = useCallback(
    (type?: CredentialType): boolean => {
      if (!state.credential || !state.isVerified) {
        return false
      }

      if (type && state.credential.credentialType !== type) {
        return false
      }

      return true
    },
    [state.credential, state.isVerified]
  )

  // Get credential DID
  const getCredentialDID = useCallback((): string | null => {
    if (!wallet.publicKey) return null
    return createSolanaDID(wallet.publicKey, config.network)
  }, [wallet.publicKey, config.network])

  // Modal controls
  const openModal = useCallback(() => {
    setIsModalOpen(true)
  }, [])

  const closeModal = useCallback(() => {
    setIsModalOpen(false)
    if (config.onClose) {
      config.onClose()
    }
  }, [config])

  // Set step manually
  const setStep = useCallback((step: VerificationStep) => {
    setState((prev) => ({ ...prev, currentStep: step }))
  }, [])

  // Auto-fetch credential when wallet connects
  useEffect(() => {
    if (wallet.publicKey) {
      fetchCredential()
    } else {
      setState(defaultState)
      setKycSession(null)
    }
  }, [wallet.publicKey]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <CredentialContext.Provider
      value={{
        state,
        config,
        kycSession,
        wallet,
        fetchCredential,
        fetchCredentialWithVC,
        verifyCredential,
        startKYCSession,
        submitVerificationCode,
        cancelKYCSession,
        createKYCSession,
        updateKYCSessionData,
        submitKYCSession,
        hasValidCredential,
        getCredentialDID,
        openModal,
        closeModal,
        isModalOpen,
        setStep,
      }}
    >
      {children}
    </CredentialContext.Provider>
  )
}

export function useCredential() {
  const context = useContext(CredentialContext)
  if (!context) {
    throw new Error('useCredential must be used within a CredentialProvider')
  }
  return context
}

// Helper function to map OnChainCredentialData to Credential
function mapOnChainToCredential(
  data: OnChainCredentialData,
  holderPubkey: PublicKey,
  network: string,
  vcData?: { verifiableCredential?: VerifiableCredential; didDocument?: DIDDocument; credentialPDA?: string; signature?: string }
): Credential {
  const did = createSolanaDID(holderPubkey, network as 'localnet' | 'devnet' | 'mainnet-beta')
  return {
    holder: data.holder,
    issuer: data.issuer,
    credentialType: data.credentialType,
    status: data.status,
    issuedAt: new SimpleBN(data.issuedAt) as any,
    expiresAt: new SimpleBN(data.expiresAt) as any,
    lastVerifiedAt: new SimpleBN(data.lastVerifiedAt) as any,
    metadataUri: data.metadataUri,
    revocationReason: data.revocationReason || null,
    version: data.version,
    bump: data.bump,
    did,
    verifiableCredential: vcData?.verifiableCredential,
    didDocument: vcData?.didDocument,
    credentialPDA: vcData?.credentialPDA,
    issuanceSignature: vcData?.signature,
  }
}

// Helper function to map API credential
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapApiCredential(
  data: any,
  holderPubkey: PublicKey,
  network: string,
  vcData?: { verifiableCredential?: VerifiableCredential; didDocument?: DIDDocument; credentialPDA?: string; signature?: string }
): Credential {
  const did = createSolanaDID(holderPubkey, network as 'localnet' | 'devnet' | 'mainnet-beta')
  return {
    holder: new PublicKey(data.user || data.holder || holderPubkey.toBase58()),
    issuer: new PublicKey(data.issuer),
    credentialType: data.credentialType as CredentialType,
    status: data.status as CredentialStatus,
    issuedAt: new SimpleBN(data.issuedAt) as any,
    expiresAt: new SimpleBN(data.expiresAt) as any,
    lastVerifiedAt: new SimpleBN(data.issuedAt) as any,
    metadataUri: data.metadata || data.metadataUri || '',
    revocationReason: null,
    version: 1,
    bump: 0,
    did,
    verifiableCredential: vcData?.verifiableCredential,
    didDocument: vcData?.didDocument,
    credentialPDA: vcData?.credentialPDA || data.publicKey,
    issuanceSignature: vcData?.signature,
  }
}
