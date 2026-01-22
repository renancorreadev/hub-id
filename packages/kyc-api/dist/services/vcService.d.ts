/**
 * Verifiable Credential Service
 *
 * Creates W3C compliant Verifiable Credentials and stores metadata on IPFS
 */
import { PublicKey } from '@solana/web3.js';
import { VerifiableCredential, DIDDocument } from '../utils/did.js';
export interface CreateVCResult {
    success: boolean;
    verifiableCredential?: VerifiableCredential;
    didDocument?: DIDDocument;
    metadataUri?: string;
    ipfsHash?: string;
    error?: string;
}
export interface VCMetadata {
    '@context': string[];
    verifiableCredential: VerifiableCredential;
    holderDIDDocument: DIDDocument;
    issuerDIDDocument: DIDDocument;
    onChainCredential: {
        programId: string;
        credentialPDA: string;
        signature?: string;
    };
    version: string;
    createdAt: string;
}
declare class VCService {
    /**
     * Create a complete Verifiable Credential package
     * - Creates holder and issuer DID Documents
     * - Creates the Verifiable Credential
     * - Signs the credential
     * - Uploads metadata to IPFS
     */
    createVC(params: {
        holderWallet: string;
        credentialType: string;
        credentialPDA: string;
        sessionData: Record<string, any>;
        expiresAt: Date;
        signature?: string;
    }): Promise<CreateVCResult>;
    /**
     * Sign a Verifiable Credential using Ed25519
     */
    private signCredential;
    /**
     * Verify a Verifiable Credential signature
     */
    verifyCredentialSignature(vc: VerifiableCredential): Promise<{
        valid: boolean;
        error?: string;
    }>;
    /**
     * Extract public key from a did:sol DID
     */
    private extractPublicKeyFromDID;
    /**
     * Fetch and verify a credential from IPFS
     */
    fetchAndVerifyVC(metadataUri: string): Promise<{
        valid: boolean;
        metadata?: VCMetadata;
        error?: string;
    }>;
    /**
     * Create a DID Document for a wallet
     */
    createDIDDocument(publicKey: PublicKey | string): DIDDocument;
    /**
     * Create a DID for a wallet
     */
    createDID(publicKey: PublicKey | string): string;
}
export declare const vcService: VCService;
export {};
//# sourceMappingURL=vcService.d.ts.map