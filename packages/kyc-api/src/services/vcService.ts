/**
 * Verifiable Credential Service
 *
 * Creates W3C compliant Verifiable Credentials and stores metadata on IPFS
 */

import { PublicKey, Keypair } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import { config } from '../config.js';
import { ipfsService } from './ipfsService.js';
import {
  createDID,
  createDIDDocument,
  createVerifiableCredential,
  createCredentialSubject,
  createCredentialProof,
  VerifiableCredential,
  DIDDocument,
} from '../utils/did.js';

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

class VCService {
  /**
   * Create a complete Verifiable Credential package
   * - Creates holder and issuer DID Documents
   * - Creates the Verifiable Credential
   * - Signs the credential
   * - Uploads metadata to IPFS
   */
  async createVC(params: {
    holderWallet: string;
    credentialType: string;
    credentialPDA: string;
    sessionData: Record<string, any>;
    expiresAt: Date;
    signature?: string;
  }): Promise<CreateVCResult> {
    try {
      const { holderWallet, credentialType, credentialPDA, sessionData, expiresAt, signature } = params;

      // Get issuer keypair
      const issuerKeypair = config.issuer.keypair;
      if (!issuerKeypair) {
        return { success: false, error: 'Issuer not configured' };
      }

      // Create DIDs
      const holderPubkey = new PublicKey(holderWallet);
      const holderDid = createDID(holderPubkey);
      const issuerDid = createDID(issuerKeypair.publicKey);

      // Create DID Documents
      const holderDIDDocument = createDIDDocument(holderPubkey);
      const issuerDIDDocument = createDIDDocument(issuerKeypair.publicKey);

      // Create credential ID (using the on-chain PDA)
      const credentialId = `${issuerDid}:credential:${credentialPDA}`;

      // Create credential subject
      const credentialSubject = createCredentialSubject(credentialType, sessionData);

      // Create the Verifiable Credential
      const vc = createVerifiableCredential({
        credentialId,
        issuerDid,
        holderDid,
        credentialType,
        issuanceDate: new Date(),
        expirationDate: expiresAt,
        credentialSubject,
      });

      // Sign the credential
      const signedVC = await this.signCredential(vc, issuerKeypair);

      // Create full metadata
      const metadata: VCMetadata = {
        '@context': [
          'https://www.w3.org/2018/credentials/v1',
          'https://credential-id.io/contexts/metadata/v1',
        ],
        verifiableCredential: signedVC,
        holderDIDDocument,
        issuerDIDDocument,
        onChainCredential: {
          programId: config.program.credentialProgramId.toString(),
          credentialPDA,
          signature,
        },
        version: '1.0.0',
        createdAt: new Date().toISOString(),
      };

      // Upload to IPFS if configured
      let metadataUri: string | undefined;
      let ipfsHash: string | undefined;

      if (ipfsService.isConfigured()) {
        try {
          const uploadResult = await ipfsService.uploadJson(
            metadata,
            `credential-${credentialPDA.slice(0, 8)}.json`
          );
          metadataUri = uploadResult.ipfsUri;
          ipfsHash = uploadResult.ipfsHash;
        } catch (ipfsError: any) {
          console.warn('IPFS upload failed, continuing without metadata URI:', ipfsError.message);
        }
      }

      return {
        success: true,
        verifiableCredential: signedVC,
        didDocument: holderDIDDocument,
        metadataUri,
        ipfsHash,
      };
    } catch (error: any) {
      console.error('Create VC error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Sign a Verifiable Credential using Ed25519
   */
  private async signCredential(
    vc: VerifiableCredential,
    issuerKeypair: Keypair
  ): Promise<VerifiableCredential> {
    // Create the message to sign (credential without proof)
    const message = JSON.stringify({
      '@context': vc['@context'],
      id: vc.id,
      type: vc.type,
      issuer: vc.issuer,
      issuanceDate: vc.issuanceDate,
      expirationDate: vc.expirationDate,
      credentialSubject: vc.credentialSubject,
    });

    // Sign using Ed25519
    const messageBytes = new TextEncoder().encode(message);
    const signatureBytes = nacl.sign.detached(messageBytes, issuerKeypair.secretKey);
    const proofValue = bs58.encode(signatureBytes);

    // Create and attach proof
    const proof = createCredentialProof({
      verificationMethod: `${vc.issuer.id}#key-1`,
      proofValue,
      created: new Date(),
    });

    return {
      ...vc,
      proof,
    };
  }

  /**
   * Verify a Verifiable Credential signature
   */
  async verifyCredentialSignature(vc: VerifiableCredential): Promise<{
    valid: boolean;
    error?: string;
  }> {
    try {
      if (!vc.proof) {
        return { valid: false, error: 'No proof found in credential' };
      }

      // Extract issuer public key from DID
      const issuerDid = typeof vc.issuer === 'string' ? vc.issuer : vc.issuer.id;
      const issuerPubkey = this.extractPublicKeyFromDID(issuerDid);
      if (!issuerPubkey) {
        return { valid: false, error: 'Invalid issuer DID' };
      }

      // Recreate the message that was signed
      const message = JSON.stringify({
        '@context': vc['@context'],
        id: vc.id,
        type: vc.type,
        issuer: vc.issuer,
        issuanceDate: vc.issuanceDate,
        expirationDate: vc.expirationDate,
        credentialSubject: vc.credentialSubject,
      });

      const messageBytes = new TextEncoder().encode(message);
      const signatureBytes = bs58.decode(vc.proof.proofValue);
      const publicKeyBytes = new PublicKey(issuerPubkey).toBytes();

      // Verify signature
      const isValid = nacl.sign.detached.verify(messageBytes, signatureBytes, publicKeyBytes);

      return { valid: isValid };
    } catch (error: any) {
      return { valid: false, error: error.message };
    }
  }

  /**
   * Extract public key from a did:sol DID
   */
  private extractPublicKeyFromDID(did: string): string | null {
    const parts = did.split(':');
    if (parts.length === 3) {
      return parts[2]; // did:sol:publicKey
    }
    if (parts.length === 4) {
      return parts[3]; // did:sol:network:publicKey
    }
    return null;
  }

  /**
   * Fetch and verify a credential from IPFS
   */
  async fetchAndVerifyVC(metadataUri: string): Promise<{
    valid: boolean;
    metadata?: VCMetadata;
    error?: string;
  }> {
    try {
      // Fetch from IPFS
      const metadata = await ipfsService.fetchMetadata(metadataUri) as unknown as VCMetadata;
      if (!metadata) {
        return { valid: false, error: 'Failed to fetch metadata from IPFS' };
      }

      // Verify the signature
      const verifyResult = await this.verifyCredentialSignature(metadata.verifiableCredential);
      if (!verifyResult.valid) {
        return { valid: false, error: verifyResult.error, metadata };
      }

      // Check expiration
      if (metadata.verifiableCredential.expirationDate) {
        const expirationDate = new Date(metadata.verifiableCredential.expirationDate);
        if (expirationDate < new Date()) {
          return { valid: false, error: 'Credential has expired', metadata };
        }
      }

      return { valid: true, metadata };
    } catch (error: any) {
      return { valid: false, error: error.message };
    }
  }

  /**
   * Create a DID Document for a wallet
   */
  createDIDDocument(publicKey: PublicKey | string): DIDDocument {
    return createDIDDocument(publicKey);
  }

  /**
   * Create a DID for a wallet
   */
  createDID(publicKey: PublicKey | string): string {
    return createDID(publicKey);
  }
}

export const vcService = new VCService();
