/**
 * On-Chain Credential Verification Module
 *
 * This module provides direct on-chain verification utilities for dApps
 * to verify credentials without needing the full SDK UI components.
 *
 * Usage for DeFi/Web2 apps:
 *
 * ```typescript
 * import {
 *   fetchCredentialOnChain,
 *   isCredentialValid,
 *   getCredentialPda,
 *   verifyWalletHasCredential
 * } from '@credential-id/react/onchain'
 *
 * // Simple verification
 * const hasValidCredential = await verifyWalletHasCredential(connection, walletPubkey)
 *
 * // Or fetch full credential data
 * const credential = await fetchCredentialOnChain(connection, walletPubkey)
 * if (credential && isCredentialValid(credential)) {
 *   // Allow access
 * }
 * ```
 */

import { PublicKey, type Connection } from '@solana/web3.js'
import { CredentialStatus, CredentialType, type NetworkType } from '../types'

// Program ID
export const CREDENTIAL_PROGRAM_ID = new PublicKey('FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt')

// PDA Seeds as Uint8Array (browser-compatible, no Buffer dependency)
const encoder = new TextEncoder()
const CREDENTIAL_SEED = encoder.encode('credential')
const NETWORK_SEED = encoder.encode('credential_network')
const ISSUER_SEED = encoder.encode('issuer')

// Expected discriminator for UserCredential account
const CREDENTIAL_DISCRIMINATOR = new Uint8Array([209, 222, 133, 185, 15, 122, 136, 44])

/**
 * On-chain credential data structure
 */
export interface OnChainCredentialData {
  holder: PublicKey
  issuer: PublicKey
  credentialType: CredentialType
  status: CredentialStatus
  issuedAt: number
  expiresAt: number
  lastVerifiedAt: number
  metadataUri: string
  revocationReason: string
  version: number
  bump: number
}

/**
 * Credential verification result
 */
export interface CredentialVerificationResult {
  isValid: boolean
  exists: boolean
  credential: OnChainCredentialData | null
  error?: string
  reason?: 'not_found' | 'expired' | 'revoked' | 'suspended' | 'invalid_type'
}

/**
 * Get the PDA address for a user's credential account
 *
 * @param holder - The wallet public key of the credential holder
 * @param programId - Optional custom program ID (defaults to main program)
 * @returns The PDA address and bump
 */
export function getCredentialPda(
  holder: PublicKey | string,
  programId: PublicKey = CREDENTIAL_PROGRAM_ID
): [PublicKey, number] {
  const holderPubkey = typeof holder === 'string' ? new PublicKey(holder) : holder
  return PublicKey.findProgramAddressSync(
    [CREDENTIAL_SEED, holderPubkey.toBuffer()],
    programId
  )
}

/**
 * Get the PDA address for the network configuration account
 *
 * @param programId - Optional custom program ID
 * @returns The PDA address and bump
 */
export function getNetworkPda(programId: PublicKey = CREDENTIAL_PROGRAM_ID): [PublicKey, number] {
  return PublicKey.findProgramAddressSync([NETWORK_SEED], programId)
}

/**
 * Get the PDA address for an issuer account
 *
 * @param authority - The issuer's authority public key
 * @param programId - Optional custom program ID
 * @returns The PDA address and bump
 */
export function getIssuerPda(
  authority: PublicKey | string,
  programId: PublicKey = CREDENTIAL_PROGRAM_ID
): [PublicKey, number] {
  const authorityPubkey = typeof authority === 'string' ? new PublicKey(authority) : authority
  return PublicKey.findProgramAddressSync(
    [ISSUER_SEED, authorityPubkey.toBuffer()],
    programId
  )
}

/**
 * Decode credential type from on-chain enum
 */
function decodeCredentialType(typeValue: number): CredentialType {
  const types: CredentialType[] = [
    CredentialType.KycBasic,
    CredentialType.KycFull,
    CredentialType.AccreditedInvestor,
    CredentialType.QualifiedPurchaser,
    CredentialType.BrazilianCpf,
    CredentialType.BrazilianCnpj,
  ]
  return types[typeValue] || CredentialType.KycBasic
}

/**
 * Decode credential status from on-chain enum
 */
function decodeCredentialStatus(statusValue: number): CredentialStatus {
  const statuses: CredentialStatus[] = [
    CredentialStatus.Active,
    CredentialStatus.Expired,
    CredentialStatus.Revoked,
    CredentialStatus.Suspended,
  ]
  return statuses[statusValue] || CredentialStatus.Active
}

/**
 * Helper to read i64 from Uint8Array (little-endian)
 */
function readInt64LE(data: Uint8Array, offset: number): number {
  const view = new DataView(data.buffer, data.byteOffset + offset, 8)
  // Read as two 32-bit values and combine (handles up to 53 bits safely)
  const low = view.getUint32(0, true)
  const high = view.getInt32(4, true)
  return high * 0x100000000 + low
}

/**
 * Helper to read u32 from Uint8Array (little-endian)
 */
function readUint32LE(data: Uint8Array, offset: number): number {
  const view = new DataView(data.buffer, data.byteOffset + offset, 4)
  return view.getUint32(0, true)
}

/**
 * Helper to compare two Uint8Arrays
 */
function arraysEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}

/**
 * Decode credential account data from raw bytes
 */
function decodeCredentialAccount(data: Uint8Array): OnChainCredentialData | null {
  try {
    // Account discriminator is 8 bytes
    const discriminator = data.slice(0, 8)

    if (!arraysEqual(discriminator, CREDENTIAL_DISCRIMINATOR)) {
      return null
    }

    let offset = 8

    // holder: pubkey (32 bytes)
    const holder = new PublicKey(data.slice(offset, offset + 32))
    offset += 32

    // issuer: pubkey (32 bytes)
    const issuer = new PublicKey(data.slice(offset, offset + 32))
    offset += 32

    // credential_type: enum (1 byte)
    const credentialTypeValue = data[offset]
    offset += 1

    // status: enum (1 byte)
    const statusValue = data[offset]
    offset += 1

    // issued_at: i64 (8 bytes)
    const issuedAt = readInt64LE(data, offset)
    offset += 8

    // expires_at: i64 (8 bytes)
    const expiresAt = readInt64LE(data, offset)
    offset += 8

    // last_verified_at: i64 (8 bytes)
    const lastVerifiedAt = readInt64LE(data, offset)
    offset += 8

    // metadata_uri: string (4 bytes length + string)
    const metadataUriLength = readUint32LE(data, offset)
    offset += 4
    const metadataUriBytes = data.slice(offset, offset + metadataUriLength)
    const metadataUri = new TextDecoder().decode(metadataUriBytes)
    offset += metadataUriLength

    // revocation_reason: string (4 bytes length + string)
    const revocationReasonLength = readUint32LE(data, offset)
    offset += 4
    const revocationReasonBytes = data.slice(offset, offset + revocationReasonLength)
    const revocationReason = new TextDecoder().decode(revocationReasonBytes)
    offset += revocationReasonLength

    // version: u8 (1 byte)
    const version = data[offset]
    offset += 1

    // bump: u8 (1 byte)
    const bump = data[offset]

    return {
      holder,
      issuer,
      credentialType: decodeCredentialType(credentialTypeValue),
      status: decodeCredentialStatus(statusValue),
      issuedAt,
      expiresAt,
      lastVerifiedAt,
      metadataUri,
      revocationReason,
      version,
      bump,
    }
  } catch (error) {
    console.error('Failed to decode credential account:', error)
    return null
  }
}

/**
 * Fetch a credential directly from the blockchain
 *
 * @param connection - Solana connection
 * @param holder - The wallet public key of the credential holder
 * @param programId - Optional custom program ID
 * @returns The credential data or null if not found
 */
export async function fetchCredentialOnChain(
  connection: Connection,
  holder: PublicKey | string,
  programId: PublicKey = CREDENTIAL_PROGRAM_ID
): Promise<OnChainCredentialData | null> {
  try {
    const [credentialPda] = getCredentialPda(holder, programId)
    const accountInfo = await connection.getAccountInfo(credentialPda)

    if (!accountInfo || !accountInfo.data) {
      return null
    }

    return decodeCredentialAccount(accountInfo.data)
  } catch (error) {
    console.error('Failed to fetch credential:', error)
    return null
  }
}

/**
 * Check if a credential is currently valid
 *
 * @param credential - The credential data
 * @returns True if the credential is active and not expired
 */
export function isCredentialValid(credential: OnChainCredentialData | null): boolean {
  if (!credential) return false

  const now = Math.floor(Date.now() / 1000)

  // Check status is active
  if (credential.status !== CredentialStatus.Active) {
    return false
  }

  // Check not expired (0 = never expires)
  if (credential.expiresAt > 0 && credential.expiresAt < now) {
    return false
  }

  return true
}

/**
 * Check if a credential matches the required type
 *
 * @param credential - The credential data
 * @param requiredType - The required credential type (optional)
 * @returns True if the credential type matches or no type is required
 */
export function isCredentialTypeMatch(
  credential: OnChainCredentialData | null,
  requiredType?: CredentialType
): boolean {
  if (!credential) return false
  if (!requiredType) return true
  return credential.credentialType === requiredType
}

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
export async function verifyWalletCredential(
  connection: Connection,
  holder: PublicKey | string,
  requiredType?: CredentialType,
  programId: PublicKey = CREDENTIAL_PROGRAM_ID
): Promise<CredentialVerificationResult> {
  try {
    const credential = await fetchCredentialOnChain(connection, holder, programId)

    if (!credential) {
      return {
        isValid: false,
        exists: false,
        credential: null,
        reason: 'not_found',
      }
    }

    const now = Math.floor(Date.now() / 1000)

    // Check status
    if (credential.status === CredentialStatus.Revoked) {
      return {
        isValid: false,
        exists: true,
        credential,
        reason: 'revoked',
      }
    }

    if (credential.status === CredentialStatus.Suspended) {
      return {
        isValid: false,
        exists: true,
        credential,
        reason: 'suspended',
      }
    }

    if (credential.status === CredentialStatus.Expired) {
      return {
        isValid: false,
        exists: true,
        credential,
        reason: 'expired',
      }
    }

    // Check expiry
    if (credential.expiresAt > 0 && credential.expiresAt < now) {
      return {
        isValid: false,
        exists: true,
        credential,
        reason: 'expired',
      }
    }

    // Check type if required
    if (requiredType && credential.credentialType !== requiredType) {
      return {
        isValid: false,
        exists: true,
        credential,
        reason: 'invalid_type',
      }
    }

    return {
      isValid: true,
      exists: true,
      credential,
    }
  } catch (error) {
    return {
      isValid: false,
      exists: false,
      credential: null,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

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
export async function hasValidCredential(
  connection: Connection,
  holder: PublicKey | string,
  requiredType?: CredentialType,
  programId: PublicKey = CREDENTIAL_PROGRAM_ID
): Promise<boolean> {
  const result = await verifyWalletCredential(connection, holder, requiredType, programId)
  return result.isValid
}

/**
 * Get days until credential expires
 *
 * @param credential - The credential data
 * @returns Number of days until expiry, or Infinity if never expires, or 0 if already expired
 */
export function getDaysUntilExpiry(credential: OnChainCredentialData | null): number {
  if (!credential) return 0
  if (credential.expiresAt === 0) return Infinity

  const now = Math.floor(Date.now() / 1000)
  const secondsRemaining = credential.expiresAt - now

  if (secondsRemaining <= 0) return 0

  return Math.ceil(secondsRemaining / (60 * 60 * 24))
}

/**
 * Check if credential is expiring soon (within given days)
 *
 * @param credential - The credential data
 * @param withinDays - Number of days to consider "soon" (default 30)
 * @returns True if credential expires within the given days
 */
export function isExpiringSoon(
  credential: OnChainCredentialData | null,
  withinDays: number = 30
): boolean {
  if (!credential) return false
  const daysRemaining = getDaysUntilExpiry(credential)
  return daysRemaining > 0 && daysRemaining <= withinDays
}

/**
 * Create a DID string from a public key
 *
 * @param publicKey - The public key
 * @param network - The Solana network (default: devnet)
 * @returns The DID string
 */
export function createDIDFromPublicKey(
  publicKey: PublicKey | string,
  network: NetworkType = 'devnet'
): string {
  const pubkeyStr = typeof publicKey === 'string' ? publicKey : publicKey.toBase58()
  return `did:sol:${network}:${pubkeyStr}`
}

/**
 * Parse a DID string to extract the public key
 *
 * @param did - The DID string
 * @returns The public key and network, or null if invalid
 */
export function parseDIDString(
  did: string
): { publicKey: string; network: NetworkType } | null {
  const match = did.match(/^did:sol:(localnet|devnet|mainnet-beta):([A-HJ-NP-Za-km-z1-9]+)$/)
  if (!match) return null
  return {
    network: match[1] as NetworkType,
    publicKey: match[2],
  }
}
