/**
 * DID and Verifiable Credential Routes
 *
 * Endpoints for W3C DID and Verifiable Credential operations
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { PublicKey } from '@solana/web3.js';
import { validateBody } from '../middleware/validation.js';
import { vcService } from '../services/vcService.js';
import { credentialService } from '../services/credentialService.js';
import {
  createDID,
  createDIDDocument,
  parseDID,
  isValidDID,
} from '../utils/did.js';
import { config } from '../config.js';

const router = Router();

// Schema for resolve DID
const ResolveDIDSchema = z.object({
  did: z.string().refine(isValidDID, { message: 'Invalid DID format' }),
});

// Schema for wallet address
const WalletSchema = z.object({
  walletAddress: z.string().min(32).max(44),
});

// Schema for verify VC
const VerifyVCSchema = z.object({
  metadataUri: z.string().url().or(z.string().startsWith('ipfs://')),
});

/**
 * GET /api/did/:walletAddress
 * Get DID for a wallet address
 */
router.get('/:walletAddress', async (req: Request, res: Response) => {
  try {
    const { walletAddress } = req.params;

    // Validate wallet address
    let pubkey: PublicKey;
    try {
      pubkey = new PublicKey(walletAddress);
    } catch {
      return res.status(400).json({ error: 'Invalid wallet address' });
    }

    const did = createDID(pubkey);

    return res.json({
      did,
      network: config.solana.network,
      walletAddress,
    });
  } catch (error: any) {
    console.error('Get DID error:', error);
    return res.status(500).json({ error: 'Failed to get DID' });
  }
});

/**
 * GET /api/did/:walletAddress/document
 * Get DID Document for a wallet address
 */
router.get('/:walletAddress/document', async (req: Request, res: Response) => {
  try {
    const { walletAddress } = req.params;

    // Validate wallet address
    let pubkey: PublicKey;
    try {
      pubkey = new PublicKey(walletAddress);
    } catch {
      return res.status(400).json({ error: 'Invalid wallet address' });
    }

    const didDocument = createDIDDocument(pubkey);

    return res.json(didDocument);
  } catch (error: any) {
    console.error('Get DID Document error:', error);
    return res.status(500).json({ error: 'Failed to get DID Document' });
  }
});

/**
 * POST /api/did/resolve
 * Resolve a DID to its document
 */
router.post('/resolve', validateBody(ResolveDIDSchema), async (req: Request, res: Response) => {
  try {
    const { did } = req.body;

    const parsed = parseDID(did);
    if (!parsed) {
      return res.status(400).json({ error: 'Invalid DID format' });
    }

    // Create DID Document
    const didDocument = createDIDDocument(parsed.publicKey, parsed.network);

    // Check if this wallet has a credential
    const credentialResult = await credentialService.getCredential(parsed.publicKey);

    return res.json({
      didDocument,
      didResolutionMetadata: {
        contentType: 'application/did+ld+json',
        retrieved: new Date().toISOString(),
      },
      didDocumentMetadata: {
        created: new Date().toISOString(),
        network: parsed.network,
      },
      credential: credentialResult.success ? credentialResult.credential : null,
    });
  } catch (error: any) {
    console.error('Resolve DID error:', error);
    return res.status(500).json({ error: 'Failed to resolve DID' });
  }
});

/**
 * GET /api/did/:walletAddress/credential
 * Get Verifiable Credential for a wallet
 */
router.get('/:walletAddress/credential', async (req: Request, res: Response) => {
  try {
    const { walletAddress } = req.params;

    // Validate wallet address
    let pubkey: PublicKey;
    try {
      pubkey = new PublicKey(walletAddress);
    } catch {
      return res.status(400).json({ error: 'Invalid wallet address' });
    }

    // Get on-chain credential
    const credentialResult = await credentialService.getCredential(walletAddress);

    if (!credentialResult.success || !credentialResult.credential) {
      return res.status(404).json({ error: 'No credential found for this wallet' });
    }

    // Get the DID
    const holderDid = createDID(pubkey);

    // Return credential info with DID
    return res.json({
      holderDid,
      onChainCredential: credentialResult.credential,
      didDocument: createDIDDocument(pubkey),
    });
  } catch (error: any) {
    console.error('Get credential error:', error);
    return res.status(500).json({ error: 'Failed to get credential' });
  }
});

/**
 * POST /api/did/verify-vc
 * Verify a Verifiable Credential from IPFS
 */
router.post('/verify-vc', validateBody(VerifyVCSchema), async (req: Request, res: Response) => {
  try {
    const { metadataUri } = req.body;

    const result = await vcService.fetchAndVerifyVC(metadataUri);

    if (!result.valid) {
      return res.status(400).json({
        valid: false,
        error: result.error,
        metadata: result.metadata,
      });
    }

    return res.json({
      valid: true,
      metadata: result.metadata,
    });
  } catch (error: any) {
    console.error('Verify VC error:', error);
    return res.status(500).json({ error: 'Failed to verify credential' });
  }
});

/**
 * GET /api/did/issuer
 * Get the issuer DID and DID Document
 */
router.get('/issuer/info', async (_req: Request, res: Response) => {
  try {
    const issuerKeypair = config.issuer.keypair;
    if (!issuerKeypair) {
      return res.status(503).json({ error: 'Issuer not configured' });
    }

    const issuerDid = createDID(issuerKeypair.publicKey);
    const issuerDidDocument = createDIDDocument(issuerKeypair.publicKey);

    return res.json({
      did: issuerDid,
      didDocument: issuerDidDocument,
      programId: config.program.credentialProgramId.toString(),
      network: config.solana.network,
    });
  } catch (error: any) {
    console.error('Get issuer info error:', error);
    return res.status(500).json({ error: 'Failed to get issuer info' });
  }
});

export default router;
