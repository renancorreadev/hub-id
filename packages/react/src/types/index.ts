import type { PublicKey } from '@solana/web3.js'

/**
 * BN-like interface for browser compatibility
 * We use this instead of @coral-xyz/anchor BN to avoid bundling issues
 */
export interface BNLike {
  toNumber(): number
  toString(): string
}

// =============================================================================
// W3C DID & Verifiable Credentials Types
// =============================================================================

/**
 * W3C DID Document for Solana
 * @see https://www.w3.org/TR/did-core/
 */
export interface DIDDocument {
  '@context': string[]
  id: string // did:sol:devnet:PUBKEY or did:sol:mainnet:PUBKEY
  controller?: string
  verificationMethod?: VerificationMethod[]
  authentication?: string[]
  assertionMethod?: string[]
  service?: ServiceEndpoint[]
}

export interface VerificationMethod {
  id: string
  type: 'Ed25519VerificationKey2020' | 'JsonWebKey2020'
  controller: string
  publicKeyMultibase?: string
  publicKeyJwk?: JsonWebKey
}

export interface ServiceEndpoint {
  id: string
  type: string
  serviceEndpoint: string
}

/**
 * W3C Verifiable Credential
 * @see https://www.w3.org/TR/vc-data-model/
 */
export interface VerifiableCredential {
  '@context': string[]
  id: string
  type: string[]
  issuer: string | { id: string; name?: string }
  issuanceDate: string
  expirationDate?: string
  credentialSubject: CredentialSubject
  credentialStatus?: CredentialStatusType
  proof?: CredentialProof
}

export interface CredentialSubject {
  id: string // DID of the holder
  [key: string]: unknown
}

export interface CredentialStatusType {
  id: string
  type: 'SolanaCredentialStatus2024'
  statusPurpose: 'revocation' | 'suspension'
  statusListCredential?: string
}

export interface CredentialProof {
  type: 'Ed25519Signature2020' | 'SolanaSignature2024'
  created: string
  verificationMethod: string
  proofPurpose: 'assertionMethod' | 'authentication'
  proofValue: string // Base58 encoded signature
}

// =============================================================================
// Credential ID Specific Types
// =============================================================================

export const CredentialType = {
  KycBasic: 'kycBasic',
  KycFull: 'kycFull',
  AccreditedInvestor: 'accreditedInvestor',
  QualifiedPurchaser: 'qualifiedPurchaser',
  BrazilianCpf: 'brazilianCpf',
  BrazilianCnpj: 'brazilianCnpj',
} as const

export type CredentialType = (typeof CredentialType)[keyof typeof CredentialType]

export const CredentialStatus = {
  Active: 'active',
  Expired: 'expired',
  Revoked: 'revoked',
  Suspended: 'suspended',
} as const

export type CredentialStatus = (typeof CredentialStatus)[keyof typeof CredentialStatus]

/**
 * On-chain credential data from the Solana program
 */
export interface OnChainCredential {
  holder: PublicKey
  issuer: PublicKey
  credentialType: CredentialType
  status: CredentialStatus
  issuedAt: BNLike
  expiresAt: BNLike
  lastVerifiedAt: BNLike
  metadataUri: string
  revocationReason: string | null
  version: number
  bump: number
}

/**
 * Full credential with W3C VC metadata
 */
export interface Credential extends OnChainCredential {
  /** W3C DID of the holder */
  did: string
  /** W3C Verifiable Credential */
  verifiableCredential?: VerifiableCredential
  /** W3C DID Document of the holder */
  didDocument?: DIDDocument
  /** On-chain PDA address */
  credentialPDA?: string
  /** Transaction signature of issuance */
  issuanceSignature?: string
}

/**
 * KYC Session verification result from API
 */
export interface KYCVerificationResult {
  passed: boolean
  reason?: string
  credentialSignature?: string
  credentialPDA?: string
  holderDid?: string
  metadataUri?: string
  verifiableCredential?: VerifiableCredential
  didDocument?: DIDDocument
}

/**
 * Full KYC session response
 */
export interface KYCSessionResponse {
  sessionId: string
  status: 'pending' | 'in_progress' | 'completed' | 'failed'
  walletAddress: string
  credentialType: string
  createdAt?: number
  expiresAt?: number
  verificationResult?: KYCVerificationResult
}

/**
 * Credential issuer information
 */
export interface CredentialIssuer {
  authority: PublicKey
  name: string
  uri: string
  isActive: boolean
  canIssueKyc: boolean
  canIssueAccredited: boolean
  credentialsIssued: BNLike
  activeCredentials: BNLike
  revokedCredentials: BNLike
  bump: number
}

/**
 * Credential network configuration
 */
export interface CredentialNetwork {
  admin: PublicKey
  name: string
  credentialFee: BNLike
  isActive: boolean
  totalCredentialsIssued: BNLike
  activeCredentials: BNLike
  totalIssuers: BNLike
  createdAt: BNLike
  bump: number
}

/**
 * Network admin actions result
 */
export interface AdminActionResult {
  success: boolean
  signature?: string
  error?: string
}

/**
 * Network status for display
 */
export interface NetworkStatus {
  isActive: boolean
  admin: string
  name: string
  totalCredentials: number
  activeCredentials: number
  totalIssuers: number
}

// =============================================================================
// Component Configuration Types
// =============================================================================

export type NetworkType = 'localnet' | 'devnet' | 'mainnet-beta'
export type ThemeMode = 'light' | 'dark' | 'auto'

export interface CredentialIDConfig {
  /** Solana network to connect to */
  network: NetworkType
  /** Program ID of the Credential ID program */
  programId: string
  /** Required credential type for verification */
  requiredCredentialType?: CredentialType
  /** Visual theme */
  theme?: ThemeMode
  /** API endpoint for KYC flow */
  apiEndpoint?: string
  /** Custom branding */
  branding?: BrandingConfig
  /** Callbacks */
  onSuccess?: (credential: Credential) => void
  onError?: (error: Error) => void
  onClose?: () => void
}

export interface BrandingConfig {
  /** Logo URL or React component */
  logo?: string | React.ReactNode
  /** Primary brand color */
  primaryColor?: string
  /** Accent color */
  accentColor?: string
  /** Company name shown in modal */
  companyName?: string
  /** Privacy policy URL */
  privacyPolicyUrl?: string
  /** Terms of service URL */
  termsUrl?: string
}

// =============================================================================
// State Types
// =============================================================================

export type VerificationStep =
  | 'connect'
  | 'checking'
  | 'identity'
  | 'processing'
  | 'issuing'
  | 'success'
  | 'error'

export interface CredentialState {
  credential: Credential | null
  loading: boolean
  error: string | null
  isVerified: boolean
  currentStep: VerificationStep
}

export interface KYCSessionData {
  sessionId: string
  email?: string
  verificationCode?: string
  documentType?: string
  status: 'pending' | 'in_progress' | 'completed' | 'failed'
}

// =============================================================================
// Event Types
// =============================================================================

export interface CredentialEvent {
  type: 'issued' | 'verified' | 'revoked' | 'refreshed' | 'closed' | 'error'
  credential?: Credential
  error?: Error
  timestamp: number
}

/**
 * Event emitted when credential is closed (rent reclaimed)
 */
export interface CredentialClosedEvent {
  holder: string
  credentialPda: string
  rentReclaimed: number
  closedBy: string
  timestamp: number
}

/**
 * Event emitted when network status changes
 */
export interface NetworkStatusChangedEvent {
  admin: string
  previousStatus: boolean
  newStatus: boolean
  timestamp: number
}

/**
 * Event emitted when issuer status changes
 */
export interface IssuerStatusChangedEvent {
  authority: string
  previousStatus: boolean
  newStatus: boolean
  changedBy: string
  timestamp: number
}

/**
 * Event emitted when admin is transferred
 */
export interface AdminTransferredEvent {
  previousAdmin: string
  newAdmin: string
  timestamp: number
}

// =============================================================================
// Utility Types
// =============================================================================

export function createSolanaDID(
  publicKey: PublicKey | string,
  network: NetworkType = 'devnet'
): string {
  const pubkeyStr = typeof publicKey === 'string' ? publicKey : publicKey.toBase58()
  return `did:sol:${network}:${pubkeyStr}`
}

export function parseSolanaDID(did: string): { network: NetworkType; publicKey: string } | null {
  const match = did.match(/^did:sol:(localnet|devnet|mainnet-beta):([A-HJ-NP-Za-km-z1-9]+)$/)
  if (!match) return null
  return {
    network: match[1] as NetworkType,
    publicKey: match[2],
  }
}
