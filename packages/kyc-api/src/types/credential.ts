import { z } from 'zod';

export const CredentialType = {
  KycBasic: { kycBasic: {} },
  KycFull: { kycFull: {} },
  AccreditedInvestor: { accreditedInvestor: {} },
  QualifiedPurchaser: { qualifiedPurchaser: {} },
  BrazilianCpf: { brazilianCpf: {} },
  BrazilianCnpj: { brazilianCnpj: {} },
} as const;

export type CredentialTypeKey = keyof typeof CredentialType;

export const CredentialStatus = {
  Active: { active: {} },
  Expired: { expired: {} },
  Revoked: { revoked: {} },
  Suspended: { suspended: {} },
} as const;

export type CredentialStatusKey = keyof typeof CredentialStatus;

// Credential type value mapping (for on-chain serialization)
export const CredentialTypeValue: Record<string, number> = {
  kycBasic: 0,
  kycFull: 1,
  accreditedInvestor: 2,
  qualifiedPurchaser: 3,
  brazilianCpf: 4,
  brazilianCnpj: 5,
};

// Credential type name mapping (for display)
export const CredentialTypeName: Record<number, string> = {
  0: 'kycBasic',
  1: 'kycFull',
  2: 'accreditedInvestor',
  3: 'qualifiedPurchaser',
  4: 'brazilianCpf',
  5: 'brazilianCnpj',
};

// Credential status value mapping
export const CredentialStatusValue: Record<string, number> = {
  active: 0,
  expired: 1,
  revoked: 2,
  suspended: 3,
};

// Credential status name mapping
export const CredentialStatusName: Record<number, string> = {
  0: 'active',
  1: 'expired',
  2: 'revoked',
  3: 'suspended',
};

// Zod schemas for validation
export const CredentialTypeSchema = z.enum([
  'kycBasic',
  'kycFull',
  'accreditedInvestor',
  'qualifiedPurchaser',
  'brazilianCpf',
  'brazilianCnpj',
]);

export const IssueCredentialSchema = z.object({
  userWallet: z.string().min(32).max(44),
  credentialType: CredentialTypeSchema,
  expiresInDays: z.number().int().min(1).max(365).default(365),
  metadata: z.string().max(256).optional(),
});

export const VerifyCredentialSchema = z.object({
  userWallet: z.string().min(32).max(44),
  requiredType: CredentialTypeSchema.optional(),
});

export const RefreshCredentialSchema = z.object({
  userWallet: z.string().min(32).max(44),
  newExpiresInDays: z.number().int().min(1).max(365),
});

export const RevokeCredentialSchema = z.object({
  userWallet: z.string().min(32).max(44),
  reason: z.string().max(256).optional(),
});

// KYC verification request schema
export const KycVerificationRequestSchema = z.object({
  walletAddress: z.string().min(32).max(44),
  credentialType: CredentialTypeSchema,
  // Basic KYC fields
  fullName: z.string().min(2).max(100).optional(),
  dateOfBirth: z.string().optional(),
  country: z.string().length(2).optional(), // ISO 3166-1 alpha-2
  // Brazilian specific
  cpf: z.string().length(11).optional(),
  cnpj: z.string().length(14).optional(),
  // Accredited investor specific
  annualIncome: z.number().optional(),
  netWorth: z.number().optional(),
  // Document verification
  documentType: z.enum(['passport', 'driverLicense', 'nationalId', 'other']).optional(),
  documentNumber: z.string().optional(),
});

export type IssueCredentialInput = z.infer<typeof IssueCredentialSchema>;
export type VerifyCredentialInput = z.infer<typeof VerifyCredentialSchema>;
export type RefreshCredentialInput = z.infer<typeof RefreshCredentialSchema>;
export type RevokeCredentialInput = z.infer<typeof RevokeCredentialSchema>;
export type KycVerificationRequest = z.infer<typeof KycVerificationRequestSchema>;

// Response types
export interface CredentialResponse {
  success: boolean;
  credential?: {
    publicKey: string;
    user: string;
    issuer: string;
    credentialType: string;
    status: string;
    issuedAt: number;
    expiresAt: number;
    metadata: string;
  };
  signature?: string;
  error?: string;
}

export interface VerificationResponse {
  success: boolean;
  isValid: boolean;
  credential?: CredentialResponse['credential'];
  reason?: string;
}

export interface KycSessionResponse {
  sessionId: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  walletAddress: string;
  credentialType: string;
  createdAt: number;
  expiresAt: number;
  verificationResult?: {
    passed: boolean;
    reason?: string;
    credentialSignature?: string;
    credentialPDA?: string;
    holderDid?: string;
    metadataUri?: string;
  };
}

// W3C DID Types
export interface DIDDocument {
  '@context': string[];
  id: string;
  verificationMethod: VerificationMethod[];
  authentication: string[];
  assertionMethod: string[];
}

export interface VerificationMethod {
  id: string;
  type: string;
  controller: string;
  publicKeyBase58?: string;
}

// W3C Verifiable Credential Types
export interface VerifiableCredential {
  '@context': string[];
  id: string;
  type: string[];
  issuer: {
    id: string;
    name?: string;
  };
  issuanceDate: string;
  expirationDate?: string;
  credentialSubject: {
    id: string;
    [key: string]: any;
  };
  proof?: CredentialProof;
}

export interface CredentialProof {
  type: string;
  created: string;
  verificationMethod: string;
  proofPurpose: string;
  proofValue: string;
}

// ============================================================================
// Network Admin Types
// ============================================================================

export interface NetworkInfo {
  admin: string;
  name: string;
  credentialFeeLamports: string;
  totalCredentialsIssued: string;
  activeCredentials: string;
  totalIssuers: string;
  isActive: boolean;
  createdAt: number;
}

export interface IssuerInfo {
  publicKey: string;
  authority: string;
  name: string;
  uri: string;
  credentialsIssued: string;
  activeCredentials: string;
  revokedCredentials: string;
  isActive: boolean;
  canIssueKyc: boolean;
  canIssueAccredited: boolean;
  registeredAt: number;
}

export interface AdminActionResult {
  success: boolean;
  signature?: string;
  error?: string;
}

// Close credential schema
export const CloseCredentialSchema = z.object({
  userWallet: z.string().min(32).max(44),
});

export type CloseCredentialInput = z.infer<typeof CloseCredentialSchema>;

// Close credential response
export interface CloseCredentialResponse {
  success: boolean;
  holder?: string;
  credentialPda?: string;
  rentReclaimed?: number;
  closedBy?: string;
  signature?: string;
  error?: string;
}

// ============================================================================
// Network Admin Schemas
// ============================================================================

// Transfer admin schema
export const TransferAdminSchema = z.object({
  newAdminWallet: z.string().min(32).max(44),
});

export type TransferAdminInput = z.infer<typeof TransferAdminSchema>;

// Set network active schema
export const SetNetworkActiveSchema = z.object({
  isActive: z.boolean(),
});

export type SetNetworkActiveInput = z.infer<typeof SetNetworkActiveSchema>;

// Set issuer active schema
export const SetIssuerActiveSchema = z.object({
  issuerAuthority: z.string().min(32).max(44),
  isActive: z.boolean(),
});

export type SetIssuerActiveInput = z.infer<typeof SetIssuerActiveSchema>;

// Register issuer schema
export const RegisterIssuerSchema = z.object({
  issuerAuthority: z.string().min(32).max(44),
  issuerName: z.string().min(1).max(64),
  issuerUri: z.string().max(200),
});

export type RegisterIssuerInput = z.infer<typeof RegisterIssuerSchema>;

// Network admin response types
export interface TransferAdminResponse extends AdminActionResult {
  previousAdmin?: string;
  newAdmin?: string;
}

export interface SetNetworkActiveResponse extends AdminActionResult {
  previousStatus?: boolean;
  newStatus?: boolean;
}

export interface SetIssuerActiveResponse extends AdminActionResult {
  issuerAuthority?: string;
  previousStatus?: boolean;
  newStatus?: boolean;
}

export interface RegisterIssuerResponse extends AdminActionResult {
  issuerAuthority?: string;
  issuerPda?: string;
  issuerName?: string;
}
