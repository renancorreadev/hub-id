import { z } from 'zod';
export declare const CredentialType: {
    readonly KycBasic: {
        readonly kycBasic: {};
    };
    readonly KycFull: {
        readonly kycFull: {};
    };
    readonly AccreditedInvestor: {
        readonly accreditedInvestor: {};
    };
    readonly QualifiedPurchaser: {
        readonly qualifiedPurchaser: {};
    };
    readonly BrazilianCpf: {
        readonly brazilianCpf: {};
    };
    readonly BrazilianCnpj: {
        readonly brazilianCnpj: {};
    };
};
export type CredentialTypeKey = keyof typeof CredentialType;
export declare const CredentialStatus: {
    readonly Active: {
        readonly active: {};
    };
    readonly Expired: {
        readonly expired: {};
    };
    readonly Revoked: {
        readonly revoked: {};
    };
    readonly Suspended: {
        readonly suspended: {};
    };
};
export type CredentialStatusKey = keyof typeof CredentialStatus;
export declare const CredentialTypeValue: Record<string, number>;
export declare const CredentialTypeName: Record<number, string>;
export declare const CredentialStatusValue: Record<string, number>;
export declare const CredentialStatusName: Record<number, string>;
export declare const CredentialTypeSchema: z.ZodEnum<["kycBasic", "kycFull", "accreditedInvestor", "qualifiedPurchaser", "brazilianCpf", "brazilianCnpj"]>;
export declare const IssueCredentialSchema: z.ZodObject<{
    userWallet: z.ZodString;
    credentialType: z.ZodEnum<["kycBasic", "kycFull", "accreditedInvestor", "qualifiedPurchaser", "brazilianCpf", "brazilianCnpj"]>;
    expiresInDays: z.ZodDefault<z.ZodNumber>;
    metadata: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    userWallet: string;
    credentialType: "kycBasic" | "kycFull" | "accreditedInvestor" | "qualifiedPurchaser" | "brazilianCpf" | "brazilianCnpj";
    expiresInDays: number;
    metadata?: string | undefined;
}, {
    userWallet: string;
    credentialType: "kycBasic" | "kycFull" | "accreditedInvestor" | "qualifiedPurchaser" | "brazilianCpf" | "brazilianCnpj";
    expiresInDays?: number | undefined;
    metadata?: string | undefined;
}>;
export declare const VerifyCredentialSchema: z.ZodObject<{
    userWallet: z.ZodString;
    requiredType: z.ZodOptional<z.ZodEnum<["kycBasic", "kycFull", "accreditedInvestor", "qualifiedPurchaser", "brazilianCpf", "brazilianCnpj"]>>;
}, "strip", z.ZodTypeAny, {
    userWallet: string;
    requiredType?: "kycBasic" | "kycFull" | "accreditedInvestor" | "qualifiedPurchaser" | "brazilianCpf" | "brazilianCnpj" | undefined;
}, {
    userWallet: string;
    requiredType?: "kycBasic" | "kycFull" | "accreditedInvestor" | "qualifiedPurchaser" | "brazilianCpf" | "brazilianCnpj" | undefined;
}>;
export declare const RefreshCredentialSchema: z.ZodObject<{
    userWallet: z.ZodString;
    newExpiresInDays: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    userWallet: string;
    newExpiresInDays: number;
}, {
    userWallet: string;
    newExpiresInDays: number;
}>;
export declare const RevokeCredentialSchema: z.ZodObject<{
    userWallet: z.ZodString;
    reason: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    userWallet: string;
    reason?: string | undefined;
}, {
    userWallet: string;
    reason?: string | undefined;
}>;
export declare const KycVerificationRequestSchema: z.ZodObject<{
    walletAddress: z.ZodString;
    credentialType: z.ZodEnum<["kycBasic", "kycFull", "accreditedInvestor", "qualifiedPurchaser", "brazilianCpf", "brazilianCnpj"]>;
    fullName: z.ZodOptional<z.ZodString>;
    dateOfBirth: z.ZodOptional<z.ZodString>;
    country: z.ZodOptional<z.ZodString>;
    cpf: z.ZodOptional<z.ZodString>;
    cnpj: z.ZodOptional<z.ZodString>;
    annualIncome: z.ZodOptional<z.ZodNumber>;
    netWorth: z.ZodOptional<z.ZodNumber>;
    documentType: z.ZodOptional<z.ZodEnum<["passport", "driverLicense", "nationalId", "other"]>>;
    documentNumber: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    credentialType: "kycBasic" | "kycFull" | "accreditedInvestor" | "qualifiedPurchaser" | "brazilianCpf" | "brazilianCnpj";
    walletAddress: string;
    fullName?: string | undefined;
    dateOfBirth?: string | undefined;
    country?: string | undefined;
    cpf?: string | undefined;
    cnpj?: string | undefined;
    annualIncome?: number | undefined;
    netWorth?: number | undefined;
    documentType?: "passport" | "driverLicense" | "nationalId" | "other" | undefined;
    documentNumber?: string | undefined;
}, {
    credentialType: "kycBasic" | "kycFull" | "accreditedInvestor" | "qualifiedPurchaser" | "brazilianCpf" | "brazilianCnpj";
    walletAddress: string;
    fullName?: string | undefined;
    dateOfBirth?: string | undefined;
    country?: string | undefined;
    cpf?: string | undefined;
    cnpj?: string | undefined;
    annualIncome?: number | undefined;
    netWorth?: number | undefined;
    documentType?: "passport" | "driverLicense" | "nationalId" | "other" | undefined;
    documentNumber?: string | undefined;
}>;
export type IssueCredentialInput = z.infer<typeof IssueCredentialSchema>;
export type VerifyCredentialInput = z.infer<typeof VerifyCredentialSchema>;
export type RefreshCredentialInput = z.infer<typeof RefreshCredentialSchema>;
export type RevokeCredentialInput = z.infer<typeof RevokeCredentialSchema>;
export type KycVerificationRequest = z.infer<typeof KycVerificationRequestSchema>;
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
export declare const CloseCredentialSchema: z.ZodObject<{
    userWallet: z.ZodString;
}, "strip", z.ZodTypeAny, {
    userWallet: string;
}, {
    userWallet: string;
}>;
export type CloseCredentialInput = z.infer<typeof CloseCredentialSchema>;
export interface CloseCredentialResponse {
    success: boolean;
    holder?: string;
    credentialPda?: string;
    rentReclaimed?: number;
    closedBy?: string;
    signature?: string;
    error?: string;
}
export declare const TransferAdminSchema: z.ZodObject<{
    newAdminWallet: z.ZodString;
}, "strip", z.ZodTypeAny, {
    newAdminWallet: string;
}, {
    newAdminWallet: string;
}>;
export type TransferAdminInput = z.infer<typeof TransferAdminSchema>;
export declare const SetNetworkActiveSchema: z.ZodObject<{
    isActive: z.ZodBoolean;
}, "strip", z.ZodTypeAny, {
    isActive: boolean;
}, {
    isActive: boolean;
}>;
export type SetNetworkActiveInput = z.infer<typeof SetNetworkActiveSchema>;
export declare const SetIssuerActiveSchema: z.ZodObject<{
    issuerAuthority: z.ZodString;
    isActive: z.ZodBoolean;
}, "strip", z.ZodTypeAny, {
    isActive: boolean;
    issuerAuthority: string;
}, {
    isActive: boolean;
    issuerAuthority: string;
}>;
export type SetIssuerActiveInput = z.infer<typeof SetIssuerActiveSchema>;
export declare const RegisterIssuerSchema: z.ZodObject<{
    issuerAuthority: z.ZodString;
    issuerName: z.ZodString;
    issuerUri: z.ZodString;
}, "strip", z.ZodTypeAny, {
    issuerAuthority: string;
    issuerName: string;
    issuerUri: string;
}, {
    issuerAuthority: string;
    issuerName: string;
    issuerUri: string;
}>;
export type RegisterIssuerInput = z.infer<typeof RegisterIssuerSchema>;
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
//# sourceMappingURL=credential.d.ts.map