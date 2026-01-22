import type { PublicKey } from '@solana/web3.js'
import type {
  DIDDocument,
  VerifiableCredential,
  CredentialProof,
  NetworkType,
  CredentialType,
} from '../types'

/**
 * Create a Solana DID from a public key
 *
 * @example
 * ```ts
 * const did = createDID(wallet.publicKey, 'devnet')
 * // "did:sol:devnet:7Lch...xyz"
 * ```
 */
export function createDID(publicKey: PublicKey | string, network: NetworkType = 'devnet'): string {
  const pubkeyStr = typeof publicKey === 'string' ? publicKey : publicKey.toBase58()
  return `did:sol:${network}:${pubkeyStr}`
}

/**
 * Parse a Solana DID into its components
 */
export function parseDID(did: string): { network: NetworkType; publicKey: string } | null {
  const match = did.match(/^did:sol:(localnet|devnet|mainnet-beta):([A-HJ-NP-Za-km-z1-9]+)$/)
  if (!match) return null
  return {
    network: match[1] as NetworkType,
    publicKey: match[2],
  }
}

/**
 * Validate a Solana DID format
 */
export function isValidDID(did: string): boolean {
  return parseDID(did) !== null
}

/**
 * Create a minimal DID Document for a Solana wallet
 *
 * @example
 * ```ts
 * const doc = createDIDDocument(wallet.publicKey, 'devnet')
 * ```
 */
export function createDIDDocument(
  publicKey: PublicKey | string,
  network: NetworkType = 'devnet'
): DIDDocument {
  const pubkeyStr = typeof publicKey === 'string' ? publicKey : publicKey.toBase58()
  const did = createDID(pubkeyStr, network)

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
        publicKeyMultibase: `z${pubkeyStr}`, // Base58 with multibase prefix
      },
    ],
    authentication: [`${did}#key-1`],
    assertionMethod: [`${did}#key-1`],
  }
}

/**
 * Create a W3C Verifiable Credential structure
 *
 * This is the metadata that should be stored off-chain (IPFS)
 * and referenced by metadataUri in the on-chain credential
 */
export function createVerifiableCredential(params: {
  credentialId: string
  issuerDid: string
  issuerName?: string
  holderDid: string
  credentialType: CredentialType
  issuanceDate: Date
  expirationDate?: Date
  claims?: Record<string, unknown>
  proof?: CredentialProof
}): VerifiableCredential {
  const {
    credentialId,
    issuerDid,
    issuerName,
    holderDid,
    credentialType,
    issuanceDate,
    expirationDate,
    claims = {},
    proof,
  } = params

  const typeMapping: Record<CredentialType, string> = {
    kycBasic: 'KYCBasicCredential',
    kycFull: 'KYCFullCredential',
    accreditedInvestor: 'AccreditedInvestorCredential',
    qualifiedPurchaser: 'QualifiedPurchaserCredential',
    brazilianCpf: 'BrazilianCPFCredential',
    brazilianCnpj: 'BrazilianCNPJCredential',
  }

  const vc: VerifiableCredential = {
    '@context': [
      'https://www.w3.org/2018/credentials/v1',
      'https://credential-id.io/contexts/v1',
    ],
    id: credentialId,
    type: ['VerifiableCredential', typeMapping[credentialType] || 'KYCCredential'],
    issuer: issuerName ? { id: issuerDid, name: issuerName } : issuerDid,
    issuanceDate: issuanceDate.toISOString(),
    credentialSubject: {
      id: holderDid,
      credentialType,
      ...claims,
    },
    credentialStatus: {
      id: `${credentialId}#status`,
      type: 'SolanaCredentialStatus2024',
      statusPurpose: 'revocation',
    },
  }

  if (expirationDate) {
    vc.expirationDate = expirationDate.toISOString()
  }

  if (proof) {
    vc.proof = proof
  }

  return vc
}

/**
 * Create a credential proof using Ed25519
 *
 * Note: Actual signing should be done on the backend with the issuer's private key
 */
export function createCredentialProof(params: {
  issuerDid: string
  signatureBase58: string
  created?: Date
}): CredentialProof {
  return {
    type: 'Ed25519Signature2020',
    created: (params.created || new Date()).toISOString(),
    verificationMethod: `${params.issuerDid}#key-1`,
    proofPurpose: 'assertionMethod',
    proofValue: params.signatureBase58,
  }
}

/**
 * Generate a unique credential ID
 */
export function generateCredentialId(
  programId: string,
  holderPubkey: string,
  network: NetworkType
): string {
  return `did:sol:${network}:${programId}:credential:${holderPubkey.slice(0, 8)}`
}
