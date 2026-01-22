// =============================================================================
// @credential-id/react - Decentralized Verifiable Credentials for Solana
// =============================================================================

// Styles (must be imported by consumer)
import './styles/modal.css'
import './styles/components.css'

// Context & Provider
export {
  CredentialProvider,
  useCredential,
  type KYCFormData,
  type KYCSessionResult,
} from './context/CredentialContext'

// Components
export {
  CredentialModal,
  CredentialGate,
  CredentialButton,
  CredentialBadge,
  CredentialDashboard,
  CredentialList,
  CredentialCard,
  CredentialDetails,
  withCredentialRequired,
} from './components'

// Facial Capture Component
export {
  FacialCapture,
  type FacialCaptureProps,
  type FacialCaptureResult,
  type FacialCaptureStatus,
} from './components/FacialCapture'

// Hooks
export {
  useCredentialStatus,
  useRequireCredential,
  useNetworkAdmin,
  useVerifyCredential,
  useMultiWalletVerification,
  type UseVerifyCredentialOptions,
  type UseVerifyCredentialResult,
  type UseMultiWalletVerificationResult,
} from './hooks'

// On-Chain Verification (for dApps to verify credentials directly)
export {
  // Program constants
  CREDENTIAL_PROGRAM_ID,
  // PDA derivation
  getCredentialPda,
  getNetworkPda,
  getIssuerPda,
  // On-chain data types
  type OnChainCredentialData,
  type CredentialVerificationResult,
  // Fetch & verify functions
  fetchCredentialOnChain,
  isCredentialValid,
  isCredentialTypeMatch,
  verifyWalletCredential,
  hasValidCredential,
  // Expiry utilities
  getDaysUntilExpiry,
  isExpiringSoon,
  // DID utilities
  createDIDFromPublicKey,
  parseDIDString,
} from './onchain'

// Utils
export {
  createDID,
  parseDID,
  isValidDID,
  createDIDDocument,
  createVerifiableCredential,
  createCredentialProof,
  generateCredentialId,
} from './utils'

// Types
export {
  // BN-like type for browser compatibility
  type BNLike,
  // W3C DID Types
  type DIDDocument,
  type VerificationMethod,
  type ServiceEndpoint,
  type VerifiableCredential,
  type CredentialSubject,
  type CredentialStatusType,
  type CredentialProof,
  // Credential ID Types
  CredentialType,
  CredentialStatus,
  type OnChainCredential,
  type Credential,
  type CredentialIssuer,
  type CredentialNetwork,
  // Admin Types
  type AdminActionResult,
  type NetworkStatus,
  // Config Types
  type NetworkType,
  type ThemeMode,
  type CredentialIDConfig,
  type BrandingConfig,
  // State Types
  type VerificationStep,
  type CredentialState,
  type KYCSessionData,
  type KYCVerificationResult,
  type KYCSessionResponse,
  type CredentialEvent,
  // Event Types (for admin operations)
  type CredentialClosedEvent,
  type NetworkStatusChangedEvent,
  type IssuerStatusChangedEvent,
  type AdminTransferredEvent,
  // Utility functions as types
  createSolanaDID,
  parseSolanaDID,
} from './types'
