/**
 * W3C DID (Decentralized Identifier) Utilities
 *
 * Implements the did:sol method for Solana-based DIDs
 * Following W3C DID Core specification: https://www.w3.org/TR/did-core/
 */
import { PublicKey } from '@solana/web3.js';
import { Network } from '../config.js';
/**
 * Create a Solana DID from a public key
 * Format: did:sol:network:publicKey
 */
export declare function createDID(publicKey: PublicKey | string, network?: Network): string;
/**
 * Parse a Solana DID
 * Returns null if invalid
 */
export declare function parseDID(did: string): {
    network: Network;
    publicKey: string;
} | null;
/**
 * Validate a Solana DID
 */
export declare function isValidDID(did: string): boolean;
/**
 * Create a DID Document following W3C DID Core spec
 */
export declare function createDIDDocument(publicKey: PublicKey | string, network?: Network): DIDDocument;
/**
 * Create a Verifiable Credential following W3C VC Data Model
 */
export declare function createVerifiableCredential(params: CreateVCParams): VerifiableCredential;
/**
 * Create credential subject based on credential type
 */
export declare function createCredentialSubject(credentialType: string, data: Record<string, any>): Record<string, any>;
/**
 * Create a credential proof (Ed25519 signature)
 */
export declare function createCredentialProof(params: {
    verificationMethod: string;
    proofValue: string;
    created?: Date;
}): CredentialProof;
export interface DIDDocument {
    '@context': string[];
    id: string;
    verificationMethod: VerificationMethod[];
    authentication: string[];
    assertionMethod: string[];
    capabilityInvocation?: string[];
    capabilityDelegation?: string[];
    service?: ServiceEndpoint[];
}
export interface VerificationMethod {
    id: string;
    type: string;
    controller: string;
    publicKeyBase58?: string;
    publicKeyMultibase?: string;
}
export interface ServiceEndpoint {
    id: string;
    type: string;
    serviceEndpoint: string;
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
export interface CreateVCParams {
    credentialId: string;
    issuerDid: string;
    holderDid: string;
    credentialType: string;
    issuanceDate: Date;
    expirationDate?: Date;
    credentialSubject?: Record<string, any>;
    proof?: CredentialProof;
}
//# sourceMappingURL=did.d.ts.map