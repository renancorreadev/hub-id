import { Connection } from '@solana/web3.js';
import { JSX as JSX_2 } from 'react/jsx-runtime';
import { PublicKey } from '@solana/web3.js';
import { ReactNode } from 'react';

/**
 * Network admin actions result
 */
export declare interface AdminActionResult {
    success: boolean;
    signature?: string;
    error?: string;
}

/**
 * Event emitted when admin is transferred
 */
export declare interface AdminTransferredEvent {
    previousAdmin: string;
    newAdmin: string;
    timestamp: number;
}

/**
 * BN-like interface for browser compatibility
 * We use this instead of @coral-xyz/anchor BN to avoid bundling issues
 */
export declare interface BNLike {
    toNumber(): number;
    toString(): string;
}

export declare interface BrandingConfig {
    /** Logo URL or React component */
    logo?: string | React.ReactNode;
    /** Primary brand color */
    primaryColor?: string;
    /** Accent color */
    accentColor?: string;
    /** Company name shown in modal */
    companyName?: string;
    /** Privacy policy URL */
    privacyPolicyUrl?: string;
    /** Terms of service URL */
    termsUrl?: string;
}

/**
 * Create a credential proof using Ed25519
 *
 * Note: Actual signing should be done on the backend with the issuer's private key
 */
export declare function createCredentialProof(params: {
    issuerDid: string;
    signatureBase58: string;
    created?: Date;
}): CredentialProof;

/**
 * Create a Solana DID from a public key
 *
 * @example
 * ```ts
 * const did = createDID(wallet.publicKey, 'devnet')
 * // "did:sol:devnet:7Lch...xyz"
 * ```
 */
export declare function createDID(publicKey: PublicKey | string, network?: NetworkType): string;

/**
 * Create a minimal DID Document for a Solana wallet
 *
 * @example
 * ```ts
 * const doc = createDIDDocument(wallet.publicKey, 'devnet')
 * ```
 */
export declare function createDIDDocument(publicKey: PublicKey | string, network?: NetworkType): DIDDocument;

/**
 * Create a DID string from a public key
 *
 * @param publicKey - The public key
 * @param network - The Solana network (default: devnet)
 * @returns The DID string
 */
export declare function createDIDFromPublicKey(publicKey: PublicKey | string, network?: NetworkType): string;

export declare function createSolanaDID(publicKey: PublicKey | string, network?: NetworkType): string;

/**
 * Create a W3C Verifiable Credential structure
 *
 * This is the metadata that should be stored off-chain (IPFS)
 * and referenced by metadataUri in the on-chain credential
 */
export declare function createVerifiableCredential(params: {
    credentialId: string;
    issuerDid: string;
    issuerName?: string;
    holderDid: string;
    credentialType: CredentialType;
    issuanceDate: Date;
    expirationDate?: Date;
    claims?: Record<string, unknown>;
    proof?: CredentialProof;
}): VerifiableCredential;

/**
 * Full credential with W3C VC metadata
 */
declare interface Credential_2 extends OnChainCredential {
    /** W3C DID of the holder */
    did: string;
    /** W3C Verifiable Credential */
    verifiableCredential?: VerifiableCredential;
    /** W3C DID Document of the holder */
    didDocument?: DIDDocument;
    /** On-chain PDA address */
    credentialPDA?: string;
    /** Transaction signature of issuance */
    issuanceSignature?: string;
}
export { Credential_2 as Credential }

export declare const CREDENTIAL_PROGRAM_ID: PublicKey;

/**
 * CredentialBadge - Display credential status badge
 *
 * @example
 * ```tsx
 * <CredentialBadge showType showExpiry />
 * ```
 */
export declare function CredentialBadge({ size, showType, showExpiry, className, compact, }: CredentialBadgeProps): JSX_2.Element;

declare interface CredentialBadgeProps {
    /** Badge size */
    size?: 'sm' | 'md' | 'lg';
    /** Show credential type */
    showType?: boolean;
    /** Show expiration */
    showExpiry?: boolean;
    /** Custom class name */
    className?: string;
    /** Compact mode - just the icon and status */
    compact?: boolean;
}

/**
 * CredentialButton - Quick action button to open verification modal
 *
 * @example
 * ```tsx
 * <CredentialButton variant="primary" showStatus />
 * ```
 */
export declare function CredentialButton({ variant, size, className, showStatus, label, }: CredentialButtonProps): JSX_2.Element;

declare interface CredentialButtonProps {
    /** Button variant */
    variant?: 'primary' | 'secondary' | 'ghost';
    /** Button size */
    size?: 'sm' | 'md' | 'lg';
    /** Custom class name */
    className?: string;
    /** Show status badge */
    showStatus?: boolean;
    /** Custom label */
    label?: string;
}

export declare function CredentialCard({ credential, variant, onClick, selected, showActions, onRefresh, onRevoke, onDownload, className, }: CredentialCardProps): JSX_2.Element;

declare interface CredentialCardProps {
    credential: Credential_2;
    /** Show full details or compact view */
    variant?: 'compact' | 'detailed';
    /** Click handler */
    onClick?: () => void;
    /** Selected state */
    selected?: boolean;
    /** Show actions */
    showActions?: boolean;
    /** Action handlers */
    onRefresh?: () => void;
    onRevoke?: () => void;
    onDownload?: () => void;
    /** Custom class name */
    className?: string;
}

/**
 * Event emitted when credential is closed (rent reclaimed)
 */
export declare interface CredentialClosedEvent {
    holder: string;
    credentialPda: string;
    rentReclaimed: number;
    closedBy: string;
    timestamp: number;
}

declare interface CredentialContextType {
    state: CredentialState;
    config: CredentialIDConfig;
    kycSession: KYCSessionData | null;
    wallet: WalletContextState | null;
    fetchCredential: () => Promise<Credential_2 | null>;
    fetchCredentialWithVC: (vcData: VCData) => Promise<Credential_2 | null>;
    verifyCredential: () => Promise<boolean>;
    startKYCSession: (email: string) => Promise<void>;
    submitVerificationCode: (code: string) => Promise<void>;
    cancelKYCSession: () => void;
    createKYCSession: (credentialType: CredentialType) => Promise<string | null>;
    updateKYCSessionData: (sessionId: string, data: KYCFormData) => Promise<boolean>;
    submitKYCSession: (sessionId: string) => Promise<KYCSessionResult>;
    hasValidCredential: (type?: CredentialType) => boolean;
    getCredentialDID: () => string | null;
    openModal: () => void;
    closeModal: () => void;
    isModalOpen: boolean;
    setStep: (step: VerificationStep) => void;
}

export declare function CredentialDashboard({ title, description, showHeader, showAddButton, onAddCredential, layout, className, }: CredentialDashboardProps): JSX_2.Element;

declare interface CredentialDashboardProps {
    /** Title override */
    title?: string;
    /** Description override */
    description?: string;
    /** Show the header section */
    showHeader?: boolean;
    /** Show add/verify button */
    showAddButton?: boolean;
    /** Custom add button handler (if not provided, opens modal) */
    onAddCredential?: () => void;
    /** Layout mode */
    layout?: 'full' | 'compact' | 'card';
    /** Custom class name */
    className?: string;
}

export declare function CredentialDetails({ credential, onRefresh, onRevoke, onDownload, onClose, showClose, className, }: CredentialDetailsProps): JSX_2.Element;

declare interface CredentialDetailsProps {
    credential: Credential_2;
    /** Refresh handler */
    onRefresh?: () => void;
    /** Revoke handler */
    onRevoke?: () => void;
    /** Download handler */
    onDownload?: () => void;
    /** Close handler */
    onClose?: () => void;
    /** Show close button */
    showClose?: boolean;
    /** Custom class name */
    className?: string;
}

export declare interface CredentialEvent {
    type: 'issued' | 'verified' | 'revoked' | 'refreshed' | 'closed' | 'error';
    credential?: Credential_2;
    error?: Error;
    timestamp: number;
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
export declare function CredentialGate({ children, requiredType, fallback, showLoading, loadingComponent, }: CredentialGateProps): JSX_2.Element;

declare interface CredentialGateProps {
    /** Content to render when credential is valid */
    children: ReactNode;
    /** Required credential type (optional - any valid credential works if not specified) */
    requiredType?: CredentialType;
    /** Custom fallback UI when not verified */
    fallback?: ReactNode;
    /** Show loading state while checking */
    showLoading?: boolean;
    /** Custom loading component */
    loadingComponent?: ReactNode;
}

export declare interface CredentialIDConfig {
    /** Solana network to connect to */
    network: NetworkType;
    /** Program ID of the Credential ID program */
    programId: string;
    /** Required credential type for verification */
    requiredCredentialType?: CredentialType;
    /** Visual theme */
    theme?: ThemeMode;
    /** API endpoint for KYC flow */
    apiEndpoint?: string;
    /** Custom branding */
    branding?: BrandingConfig;
    /** Callbacks */
    onSuccess?: (credential: Credential_2) => void;
    onError?: (error: Error) => void;
    onClose?: () => void;
}

/**
 * Credential issuer information
 */
export declare interface CredentialIssuer {
    authority: PublicKey;
    name: string;
    uri: string;
    isActive: boolean;
    canIssueKyc: boolean;
    canIssueAccredited: boolean;
    credentialsIssued: BNLike;
    activeCredentials: BNLike;
    revokedCredentials: BNLike;
    bump: number;
}

export declare function CredentialList({ credentials, loading, error, emptyMessage, selectedCredential, onSelectCredential, showFilters, showSearch, cardVariant, onRefresh, onRevoke, onDownload, className, }: CredentialListProps): JSX_2.Element;

declare interface CredentialListProps {
    credentials: Credential_2[];
    /** Loading state */
    loading?: boolean;
    /** Error message */
    error?: string | null;
    /** Empty state message */
    emptyMessage?: string;
    /** Selected credential */
    selectedCredential?: Credential_2 | null;
    /** Credential selection handler */
    onSelectCredential?: (credential: Credential_2) => void;
    /** Show filters */
    showFilters?: boolean;
    /** Show search */
    showSearch?: boolean;
    /** Card variant */
    cardVariant?: 'compact' | 'detailed';
    /** Action handlers */
    onRefresh?: (credential: Credential_2) => void;
    onRevoke?: (credential: Credential_2) => void;
    onDownload?: (credential: Credential_2) => void;
    /** Custom class name */
    className?: string;
}

export declare function CredentialModal(): JSX_2.Element | null;

/**
 * Credential network configuration
 */
export declare interface CredentialNetwork {
    admin: PublicKey;
    name: string;
    credentialFee: BNLike;
    isActive: boolean;
    totalCredentialsIssued: BNLike;
    activeCredentials: BNLike;
    totalIssuers: BNLike;
    createdAt: BNLike;
    bump: number;
}

export declare interface CredentialProof {
    type: 'Ed25519Signature2020' | 'SolanaSignature2024';
    created: string;
    verificationMethod: string;
    proofPurpose: 'assertionMethod' | 'authentication';
    proofValue: string;
}

export declare function CredentialProvider({ children, config, wallet, connection }: CredentialProviderProps): JSX_2.Element;

declare interface CredentialProviderProps {
    children: ReactNode;
    config: CredentialIDConfig;
    /** Wallet state from useWallet() - pass this from the parent app */
    wallet: WalletContextState;
    /** Connection from useConnection() - pass this from the parent app */
    connection: Connection;
}

export declare interface CredentialState {
    credential: Credential_2 | null;
    loading: boolean;
    error: string | null;
    isVerified: boolean;
    currentStep: VerificationStep;
}

export declare const CredentialStatus: {
    readonly Active: "active";
    readonly Expired: "expired";
    readonly Revoked: "revoked";
    readonly Suspended: "suspended";
};

export declare type CredentialStatus = (typeof CredentialStatus)[keyof typeof CredentialStatus];

declare interface CredentialStatusInfo {
    /** Is the credential valid and active */
    isValid: boolean;
    /** Is currently loading */
    isLoading: boolean;
    /** Has any credential (valid or not) */
    hasCredential: boolean;
    /** Is credential expired */
    isExpired: boolean;
    /** Is credential revoked */
    isRevoked: boolean;
    /** Is credential suspended */
    isSuspended: boolean;
    /** Time until expiration in milliseconds (null if no credential or already expired) */
    timeUntilExpiry: number | null;
    /** Human readable expiry string */
    expiryString: string | null;
    /** DID of the credential holder */
    did: string | null;
    /** Credential type */
    credentialType: CredentialType | null;
}

export declare interface CredentialStatusType {
    id: string;
    type: 'SolanaCredentialStatus2024';
    statusPurpose: 'revocation' | 'suspension';
    statusListCredential?: string;
}

export declare interface CredentialSubject {
    id: string;
    [key: string]: unknown;
}

export declare const CredentialType: {
    readonly KycBasic: "kycBasic";
    readonly KycFull: "kycFull";
    readonly AccreditedInvestor: "accreditedInvestor";
    readonly QualifiedPurchaser: "qualifiedPurchaser";
    readonly BrazilianCpf: "brazilianCpf";
    readonly BrazilianCnpj: "brazilianCnpj";
};

export declare type CredentialType = (typeof CredentialType)[keyof typeof CredentialType];

/**
 * Credential verification result
 */
export declare interface CredentialVerificationResult {
    isValid: boolean;
    exists: boolean;
    credential: OnChainCredentialData | null;
    error?: string;
    reason?: 'not_found' | 'expired' | 'revoked' | 'suspended' | 'invalid_type';
}

/**
 * W3C DID Document for Solana
 * @see https://www.w3.org/TR/did-core/
 */
export declare interface DIDDocument {
    '@context': string[];
    id: string;
    controller?: string;
    verificationMethod?: VerificationMethod[];
    authentication?: string[];
    assertionMethod?: string[];
    service?: ServiceEndpoint[];
}

export declare function FacialCapture({ onCapture, onError, onStatusChange, autoStart, captureDelay, showGuide, }: FacialCaptureProps): JSX_2.Element;

export declare interface FacialCaptureProps {
    onCapture: (result: FacialCaptureResult) => void;
    onError: (error: string) => void;
    onStatusChange?: (status: FacialCaptureStatus) => void;
    autoStart?: boolean;
    captureDelay?: number;
    showGuide?: boolean;
}

export declare interface FacialCaptureResult {
    imageData: string;
    timestamp: number;
    deviceInfo?: string;
}

export declare type FacialCaptureStatus = 'idle' | 'requesting_permission' | 'ready' | 'countdown' | 'capturing' | 'processing' | 'completed' | 'error';

/**
 * Fetch a credential directly from the blockchain
 *
 * @param connection - Solana connection
 * @param holder - The wallet public key of the credential holder
 * @param programId - Optional custom program ID
 * @returns The credential data or null if not found
 */
export declare function fetchCredentialOnChain(connection: Connection, holder: PublicKey | string, programId?: PublicKey): Promise<OnChainCredentialData | null>;

/**
 * Generate a unique credential ID
 */
export declare function generateCredentialId(programId: string, holderPubkey: string, network: NetworkType): string;

/**
 * Get the PDA address for a user's credential account
 *
 * @param holder - The wallet public key of the credential holder
 * @param programId - Optional custom program ID (defaults to main program)
 * @returns The PDA address and bump
 */
export declare function getCredentialPda(holder: PublicKey | string, programId?: PublicKey): [PublicKey, number];

/**
 * Get days until credential expires
 *
 * @param credential - The credential data
 * @returns Number of days until expiry, or Infinity if never expires, or 0 if already expired
 */
export declare function getDaysUntilExpiry(credential: OnChainCredentialData | null): number;

/**
 * Get the PDA address for an issuer account
 *
 * @param authority - The issuer's authority public key
 * @param programId - Optional custom program ID
 * @returns The PDA address and bump
 */
export declare function getIssuerPda(authority: PublicKey | string, programId?: PublicKey): [PublicKey, number];

/**
 * Get the PDA address for the network configuration account
 *
 * @param programId - Optional custom program ID
 * @returns The PDA address and bump
 */
export declare function getNetworkPda(programId?: PublicKey): [PublicKey, number];

/**
 * Simple boolean check if a wallet has a valid credential
 * Use this for quick checks in Transfer Hooks or access control
 *
 * @param connection - Solana connection
 * @param holder - The wallet public key to verify
 * @param requiredType - Optional required credential type
 * @param programId - Optional custom program ID
 * @returns True if the wallet has a valid credential
 */
export declare function hasValidCredential(connection: Connection, holder: PublicKey | string, requiredType?: CredentialType, programId?: PublicKey): Promise<boolean>;

/**
 * Check if a credential matches the required type
 *
 * @param credential - The credential data
 * @param requiredType - The required credential type (optional)
 * @returns True if the credential type matches or no type is required
 */
export declare function isCredentialTypeMatch(credential: OnChainCredentialData | null, requiredType?: CredentialType): boolean;

/**
 * Check if a credential is currently valid
 *
 * @param credential - The credential data
 * @returns True if the credential is active and not expired
 */
export declare function isCredentialValid(credential: OnChainCredentialData | null): boolean;

/**
 * Check if credential is expiring soon (within given days)
 *
 * @param credential - The credential data
 * @param withinDays - Number of days to consider "soon" (default 30)
 * @returns True if credential expires within the given days
 */
export declare function isExpiringSoon(credential: OnChainCredentialData | null, withinDays?: number): boolean;

/**
 * Event emitted when issuer status changes
 */
export declare interface IssuerStatusChangedEvent {
    authority: string;
    previousStatus: boolean;
    newStatus: boolean;
    changedBy: string;
    timestamp: number;
}

/**
 * Validate a Solana DID format
 */
export declare function isValidDID(did: string): boolean;

export declare interface KYCFormData {
    fullName?: string;
    cpf?: string;
    cnpj?: string;
    dateOfBirth?: string;
    country?: string;
    documentType?: string;
    documentNumber?: string;
    annualIncome?: number;
    netWorth?: number;
}

export declare interface KYCSessionData {
    sessionId: string;
    email?: string;
    verificationCode?: string;
    documentType?: string;
    status: 'pending' | 'in_progress' | 'completed' | 'failed';
}

/**
 * Full KYC session response
 */
export declare interface KYCSessionResponse {
    sessionId: string;
    status: 'pending' | 'in_progress' | 'completed' | 'failed';
    walletAddress: string;
    credentialType: string;
    createdAt?: number;
    expiresAt?: number;
    verificationResult?: KYCVerificationResult;
}

export declare interface KYCSessionResult {
    success: boolean;
    credential?: Credential_2;
    verifiableCredential?: VerifiableCredential;
    didDocument?: DIDDocument;
    credentialPDA?: string;
    signature?: string;
    holderDid?: string;
    error?: string;
}

/**
 * KYC Session verification result from API
 */
export declare interface KYCVerificationResult {
    passed: boolean;
    reason?: string;
    credentialSignature?: string;
    credentialPDA?: string;
    holderDid?: string;
    metadataUri?: string;
    verifiableCredential?: VerifiableCredential;
    didDocument?: DIDDocument;
}

/**
 * Network status for display
 */
export declare interface NetworkStatus {
    isActive: boolean;
    admin: string;
    name: string;
    totalCredentials: number;
    activeCredentials: number;
    totalIssuers: number;
}

/**
 * Event emitted when network status changes
 */
export declare interface NetworkStatusChangedEvent {
    admin: string;
    previousStatus: boolean;
    newStatus: boolean;
    timestamp: number;
}

export declare type NetworkType = 'localnet' | 'devnet' | 'mainnet-beta';

/**
 * On-chain credential data from the Solana program
 */
export declare interface OnChainCredential {
    holder: PublicKey;
    issuer: PublicKey;
    credentialType: CredentialType;
    status: CredentialStatus;
    issuedAt: BNLike;
    expiresAt: BNLike;
    lastVerifiedAt: BNLike;
    metadataUri: string;
    revocationReason: string | null;
    version: number;
    bump: number;
}

/**
 * On-chain credential data structure
 */
export declare interface OnChainCredentialData {
    holder: PublicKey;
    issuer: PublicKey;
    credentialType: CredentialType;
    status: CredentialStatus;
    issuedAt: number;
    expiresAt: number;
    lastVerifiedAt: number;
    metadataUri: string;
    revocationReason: string;
    version: number;
    bump: number;
}

/**
 * Parse a Solana DID into its components
 */
export declare function parseDID(did: string): {
    network: NetworkType;
    publicKey: string;
} | null;

/**
 * Parse a DID string to extract the public key
 *
 * @param did - The DID string
 * @returns The public key and network, or null if invalid
 */
export declare function parseDIDString(did: string): {
    publicKey: string;
    network: NetworkType;
} | null;

export declare function parseSolanaDID(did: string): {
    network: NetworkType;
    publicKey: string;
} | null;

export declare interface ServiceEndpoint {
    id: string;
    type: string;
    serviceEndpoint: string;
}

export declare type ThemeMode = 'light' | 'dark' | 'auto';

export declare function useCredential(): CredentialContextType;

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
export declare function useCredentialStatus(): CredentialStatusInfo;

export declare function useMultiWalletVerification(connection: Connection | null, wallets: (PublicKey | string)[], options?: UseVerifyCredentialOptions): UseMultiWalletVerificationResult;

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
export declare interface UseMultiWalletVerificationResult {
    /** Verification results mapped by wallet address */
    results: Map<string, CredentialVerificationResult>;
    /** Whether any verification is in progress */
    isLoading: boolean;
    /** Verify all wallets */
    verifyAll: () => Promise<Map<string, CredentialVerificationResult>>;
    /** Get result for a specific wallet */
    getResult: (wallet: PublicKey | string) => CredentialVerificationResult | undefined;
    /** Check if a specific wallet is valid */
    isWalletValid: (wallet: PublicKey | string) => boolean;
}

export declare function useNetworkAdmin(options?: UseNetworkAdminOptions): UseNetworkAdminReturn;

declare interface UseNetworkAdminOptions {
    programId?: string;
    apiEndpoint?: string;
}

declare interface UseNetworkAdminReturn {
    networkStatus: NetworkStatus | null;
    issuers: CredentialIssuer[];
    loading: boolean;
    error: string | null;
    isAdmin: boolean;
    fetchNetworkStatus: () => Promise<void>;
    fetchIssuers: () => Promise<void>;
    setNetworkActive: (isActive: boolean) => Promise<AdminActionResult>;
    setIssuerActive: (issuerAuthority: string, isActive: boolean) => Promise<AdminActionResult>;
    closeCredential: (holderAddress: string) => Promise<AdminActionResult>;
    checkIsAdmin: () => Promise<boolean>;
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
export declare function useRequireCredential(requiredType?: CredentialType): Credential_2;

export declare function useVerifyCredential(connection: Connection | null, wallet: PublicKey | string | null, options?: UseVerifyCredentialOptions): UseVerifyCredentialResult;

export declare interface UseVerifyCredentialOptions {
    /** Required credential type */
    requiredType?: CredentialType;
    /** Custom program ID */
    programId?: PublicKey;
    /** Auto-verify on mount and wallet change */
    autoVerify?: boolean;
    /** Refresh interval in milliseconds (0 = no auto refresh) */
    refreshInterval?: number;
}

export declare interface UseVerifyCredentialResult {
    /** Whether the credential is valid */
    isValid: boolean;
    /** Whether the credential exists on-chain */
    exists: boolean;
    /** Whether verification is in progress */
    isLoading: boolean;
    /** Error message if verification failed */
    error: string | null;
    /** The credential data if found */
    credential: OnChainCredentialData | null;
    /** Full verification result */
    result: CredentialVerificationResult | null;
    /** Days until credential expires */
    daysUntilExpiry: number;
    /** Whether credential is expiring soon (within 30 days) */
    expiringSoon: boolean;
    /** Manually trigger verification */
    verify: () => Promise<CredentialVerificationResult>;
    /** Clear the cached result */
    clear: () => void;
}

declare interface VCData {
    verifiableCredential?: VerifiableCredential;
    didDocument?: DIDDocument;
    credentialPDA?: string;
    signature?: string;
}

/**
 * W3C Verifiable Credential
 * @see https://www.w3.org/TR/vc-data-model/
 */
export declare interface VerifiableCredential {
    '@context': string[];
    id: string;
    type: string[];
    issuer: string | {
        id: string;
        name?: string;
    };
    issuanceDate: string;
    expirationDate?: string;
    credentialSubject: CredentialSubject;
    credentialStatus?: CredentialStatusType;
    proof?: CredentialProof;
}

export declare interface VerificationMethod {
    id: string;
    type: 'Ed25519VerificationKey2020' | 'JsonWebKey2020';
    controller: string;
    publicKeyMultibase?: string;
    publicKeyJwk?: JsonWebKey;
}

export declare type VerificationStep = 'connect' | 'checking' | 'identity' | 'processing' | 'issuing' | 'success' | 'error';

/**
 * Verify if a wallet has a valid credential
 * This is the simplest function for dApps to use
 *
 * @param connection - Solana connection
 * @param holder - The wallet public key to verify
 * @param requiredType - Optional required credential type
 * @param programId - Optional custom program ID
 * @returns Detailed verification result
 */
export declare function verifyWalletCredential(connection: Connection, holder: PublicKey | string, requiredType?: CredentialType, programId?: PublicKey): Promise<CredentialVerificationResult>;

declare interface WalletContextState {
    publicKey: PublicKey | null;
    connected: boolean;
    connecting: boolean;
    disconnecting: boolean;
    wallet: {
        adapter: {
            name: string;
            icon?: string;
        };
    } | null;
    signTransaction?: (transaction: any) => Promise<any>;
    signAllTransactions?: (transactions: any[]) => Promise<any[]>;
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
export declare function withCredentialRequired<P extends object>(Component: React.ComponentType<P>, options?: {
    requiredType?: CredentialType;
    fallback?: ReactNode;
}): (props: P) => JSX_2.Element;

export { }
