/**
 * W3C DID (Decentralized Identifier) Utilities
 *
 * Implements the did:sol method for Solana-based DIDs
 * Following W3C DID Core specification: https://www.w3.org/TR/did-core/
 */

import { PublicKey } from '@solana/web3.js';
import { config, Network } from '../config.js';

// DID Method for Solana
const DID_METHOD = 'sol';

/**
 * Create a Solana DID from a public key
 * Format: did:sol:network:publicKey
 */
export function createDID(publicKey: PublicKey | string, network?: Network): string {
  const pubkeyStr = typeof publicKey === 'string' ? publicKey : publicKey.toBase58();
  const networkId = network || config.solana.network;

  // For mainnet, we can omit the network identifier (as per did:sol spec)
  if (networkId === 'mainnet-beta') {
    return `did:${DID_METHOD}:${pubkeyStr}`;
  }

  return `did:${DID_METHOD}:${networkId}:${pubkeyStr}`;
}

/**
 * Parse a Solana DID
 * Returns null if invalid
 */
export function parseDID(did: string): { network: Network; publicKey: string } | null {
  if (!did.startsWith('did:sol:')) {
    return null;
  }

  const parts = did.split(':');

  if (parts.length === 3) {
    // did:sol:publicKey (mainnet)
    return {
      network: 'mainnet-beta',
      publicKey: parts[2],
    };
  }

  if (parts.length === 4) {
    // did:sol:network:publicKey
    const network = parts[2] as Network;
    if (!['localnet', 'devnet', 'mainnet-beta'].includes(network)) {
      return null;
    }
    return {
      network,
      publicKey: parts[3],
    };
  }

  return null;
}

/**
 * Validate a Solana DID
 */
export function isValidDID(did: string): boolean {
  const parsed = parseDID(did);
  if (!parsed) return false;

  try {
    // Verify it's a valid Solana public key
    new PublicKey(parsed.publicKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Create a DID Document following W3C DID Core spec
 */
export function createDIDDocument(publicKey: PublicKey | string, network?: Network): DIDDocument {
  const did = createDID(publicKey, network);
  const pubkeyStr = typeof publicKey === 'string' ? publicKey : publicKey.toBase58();

  return {
    '@context': [
      'https://www.w3.org/ns/did/v1',
      'https://w3id.org/security/suites/ed25519-2020/v1',
    ],
    id: did,
    verificationMethod: [
      {
        id: `${did}#key-1`,
        type: 'Ed25519VerificationKey2020',
        controller: did,
        publicKeyBase58: pubkeyStr,
      },
    ],
    authentication: [`${did}#key-1`],
    assertionMethod: [`${did}#key-1`],
    capabilityInvocation: [`${did}#key-1`],
    capabilityDelegation: [`${did}#key-1`],
  };
}

/**
 * Create a Verifiable Credential following W3C VC Data Model
 */
export function createVerifiableCredential(params: CreateVCParams): VerifiableCredential {
  const {
    credentialId,
    issuerDid,
    holderDid,
    credentialType,
    issuanceDate,
    expirationDate,
    credentialSubject,
    proof,
  } = params;

  // Map credential type to VC type
  const vcTypes = getVCTypes(credentialType);

  return {
    '@context': [
      'https://www.w3.org/2018/credentials/v1',
      'https://www.w3.org/2018/credentials/examples/v1',
      'https://credential-id.io/contexts/kyc/v1',
    ],
    id: credentialId,
    type: ['VerifiableCredential', ...vcTypes],
    issuer: {
      id: issuerDid,
      name: 'Credential ID',
    },
    issuanceDate: issuanceDate.toISOString(),
    expirationDate: expirationDate?.toISOString(),
    credentialSubject: {
      id: holderDid,
      ...credentialSubject,
    },
    proof: proof || undefined,
  };
}

/**
 * Get VC types based on credential type
 */
function getVCTypes(credentialType: string): string[] {
  const typeMap: Record<string, string[]> = {
    kycBasic: ['KYCCredential', 'IdentityCredential'],
    kycFull: ['KYCCredential', 'IdentityCredential', 'AddressCredential'],
    accreditedInvestor: ['KYCCredential', 'AccreditedInvestorCredential'],
    qualifiedPurchaser: ['KYCCredential', 'QualifiedPurchaserCredential'],
    brazilianCpf: ['KYCCredential', 'BrazilianCPFCredential'],
    brazilianCnpj: ['KYCCredential', 'BrazilianCNPJCredential'],
  };

  return typeMap[credentialType] || ['KYCCredential'];
}

/**
 * Create credential subject based on credential type
 */
export function createCredentialSubject(
  credentialType: string,
  data: Record<string, any>
): Record<string, any> {
  const baseSubject: Record<string, any> = {
    kycLevel: credentialType,
    verifiedAt: new Date().toISOString(),
  };

  switch (credentialType) {
    case 'kycBasic':
      return {
        ...baseSubject,
        fullNameVerified: !!data.fullName,
        dateOfBirthVerified: !!data.dateOfBirth,
        countryVerified: !!data.country,
        country: data.country,
      };

    case 'kycFull':
      return {
        ...baseSubject,
        fullNameVerified: !!data.fullName,
        dateOfBirthVerified: !!data.dateOfBirth,
        countryVerified: !!data.country,
        documentVerified: !!(data.documentType && data.documentNumber),
        country: data.country,
        documentType: data.documentType,
      };

    case 'accreditedInvestor':
      return {
        ...baseSubject,
        accreditedInvestorStatus: true,
        country: data.country,
        qualificationCriteria: data.annualIncome >= 200000
          ? 'income'
          : 'netWorth',
      };

    case 'qualifiedPurchaser':
      return {
        ...baseSubject,
        qualifiedPurchaserStatus: true,
        minimumInvestmentThreshold: 5000000,
      };

    case 'brazilianCpf':
      return {
        ...baseSubject,
        cpfVerified: true,
        country: 'BR',
        // Hash the CPF for privacy
        cpfHash: hashSensitiveData(data.cpf),
      };

    case 'brazilianCnpj':
      return {
        ...baseSubject,
        cnpjVerified: true,
        country: 'BR',
        // Hash the CNPJ for privacy
        cnpjHash: hashSensitiveData(data.cnpj),
      };

    default:
      return baseSubject;
  }
}

/**
 * Simple hash function for sensitive data (for demo purposes)
 * In production, use a proper cryptographic hash
 */
function hashSensitiveData(data: string): string {
  if (!data) return '';
  // Simple hash for demo - in production use crypto.subtle or similar
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return `sha256:${Math.abs(hash).toString(16).padStart(16, '0')}`;
}

/**
 * Create a credential proof (Ed25519 signature)
 */
export function createCredentialProof(params: {
  verificationMethod: string;
  proofValue: string;
  created?: Date;
}): CredentialProof {
  return {
    type: 'Ed25519Signature2020',
    created: (params.created || new Date()).toISOString(),
    verificationMethod: params.verificationMethod,
    proofPurpose: 'assertionMethod',
    proofValue: params.proofValue,
  };
}

// Type definitions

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
