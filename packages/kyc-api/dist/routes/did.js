"use strict";
/**
 * DID and Verifiable Credential Routes
 *
 * Endpoints for W3C DID and Verifiable Credential operations
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const web3_js_1 = require("@solana/web3.js");
const validation_js_1 = require("../middleware/validation.js");
const vcService_js_1 = require("../services/vcService.js");
const credentialService_js_1 = require("../services/credentialService.js");
const did_js_1 = require("../utils/did.js");
const config_js_1 = require("../config.js");
const router = (0, express_1.Router)();
// Schema for resolve DID
const ResolveDIDSchema = zod_1.z.object({
    did: zod_1.z.string().refine(did_js_1.isValidDID, { message: 'Invalid DID format' }),
});
// Schema for wallet address
const WalletSchema = zod_1.z.object({
    walletAddress: zod_1.z.string().min(32).max(44),
});
// Schema for verify VC
const VerifyVCSchema = zod_1.z.object({
    metadataUri: zod_1.z.string().url().or(zod_1.z.string().startsWith('ipfs://')),
});
/**
 * GET /api/did/:walletAddress
 * Get DID for a wallet address
 */
router.get('/:walletAddress', async (req, res) => {
    try {
        const { walletAddress } = req.params;
        // Validate wallet address
        let pubkey;
        try {
            pubkey = new web3_js_1.PublicKey(walletAddress);
        }
        catch {
            return res.status(400).json({ error: 'Invalid wallet address' });
        }
        const did = (0, did_js_1.createDID)(pubkey);
        return res.json({
            did,
            network: config_js_1.config.solana.network,
            walletAddress,
        });
    }
    catch (error) {
        console.error('Get DID error:', error);
        return res.status(500).json({ error: 'Failed to get DID' });
    }
});
/**
 * GET /api/did/:walletAddress/document
 * Get DID Document for a wallet address
 */
router.get('/:walletAddress/document', async (req, res) => {
    try {
        const { walletAddress } = req.params;
        // Validate wallet address
        let pubkey;
        try {
            pubkey = new web3_js_1.PublicKey(walletAddress);
        }
        catch {
            return res.status(400).json({ error: 'Invalid wallet address' });
        }
        const didDocument = (0, did_js_1.createDIDDocument)(pubkey);
        return res.json(didDocument);
    }
    catch (error) {
        console.error('Get DID Document error:', error);
        return res.status(500).json({ error: 'Failed to get DID Document' });
    }
});
/**
 * POST /api/did/resolve
 * Resolve a DID to its document
 */
router.post('/resolve', (0, validation_js_1.validateBody)(ResolveDIDSchema), async (req, res) => {
    try {
        const { did } = req.body;
        const parsed = (0, did_js_1.parseDID)(did);
        if (!parsed) {
            return res.status(400).json({ error: 'Invalid DID format' });
        }
        // Create DID Document
        const didDocument = (0, did_js_1.createDIDDocument)(parsed.publicKey, parsed.network);
        // Check if this wallet has a credential
        const credentialResult = await credentialService_js_1.credentialService.getCredential(parsed.publicKey);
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
    }
    catch (error) {
        console.error('Resolve DID error:', error);
        return res.status(500).json({ error: 'Failed to resolve DID' });
    }
});
/**
 * GET /api/did/:walletAddress/credential
 * Get Verifiable Credential for a wallet
 */
router.get('/:walletAddress/credential', async (req, res) => {
    try {
        const { walletAddress } = req.params;
        // Validate wallet address
        let pubkey;
        try {
            pubkey = new web3_js_1.PublicKey(walletAddress);
        }
        catch {
            return res.status(400).json({ error: 'Invalid wallet address' });
        }
        // Get on-chain credential
        const credentialResult = await credentialService_js_1.credentialService.getCredential(walletAddress);
        if (!credentialResult.success || !credentialResult.credential) {
            return res.status(404).json({ error: 'No credential found for this wallet' });
        }
        // Get the DID
        const holderDid = (0, did_js_1.createDID)(pubkey);
        // Return credential info with DID
        return res.json({
            holderDid,
            onChainCredential: credentialResult.credential,
            didDocument: (0, did_js_1.createDIDDocument)(pubkey),
        });
    }
    catch (error) {
        console.error('Get credential error:', error);
        return res.status(500).json({ error: 'Failed to get credential' });
    }
});
/**
 * POST /api/did/verify-vc
 * Verify a Verifiable Credential from IPFS
 */
router.post('/verify-vc', (0, validation_js_1.validateBody)(VerifyVCSchema), async (req, res) => {
    try {
        const { metadataUri } = req.body;
        const result = await vcService_js_1.vcService.fetchAndVerifyVC(metadataUri);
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
    }
    catch (error) {
        console.error('Verify VC error:', error);
        return res.status(500).json({ error: 'Failed to verify credential' });
    }
});
/**
 * GET /api/did/issuer
 * Get the issuer DID and DID Document
 */
router.get('/issuer/info', async (_req, res) => {
    try {
        const issuerKeypair = config_js_1.config.issuer.keypair;
        if (!issuerKeypair) {
            return res.status(503).json({ error: 'Issuer not configured' });
        }
        const issuerDid = (0, did_js_1.createDID)(issuerKeypair.publicKey);
        const issuerDidDocument = (0, did_js_1.createDIDDocument)(issuerKeypair.publicKey);
        return res.json({
            did: issuerDid,
            didDocument: issuerDidDocument,
            programId: config_js_1.config.program.credentialProgramId.toString(),
            network: config_js_1.config.solana.network,
        });
    }
    catch (error) {
        console.error('Get issuer info error:', error);
        return res.status(500).json({ error: 'Failed to get issuer info' });
    }
});
exports.default = router;
//# sourceMappingURL=did.js.map