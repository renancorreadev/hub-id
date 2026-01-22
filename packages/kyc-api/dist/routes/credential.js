"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const credentialService_js_1 = require("../services/credentialService.js");
const vcService_js_1 = require("../services/vcService.js");
const auth_js_1 = require("../middleware/auth.js");
const validation_js_1 = require("../middleware/validation.js");
const credential_js_1 = require("../types/credential.js");
const router = (0, express_1.Router)();
// GET /api/credentials/:walletAddress - Get credential for a wallet
router.get('/:walletAddress', async (req, res) => {
    try {
        const { walletAddress } = req.params;
        const result = await credentialService_js_1.credentialService.getCredential(walletAddress);
        if (!result.success) {
            return res.status(404).json({ error: result.error });
        }
        return res.json(result);
    }
    catch (error) {
        console.error('Get credential error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
// GET /api/credentials/:walletAddress/vc - Get W3C Verifiable Credential for a wallet
router.get('/:walletAddress/vc', async (req, res) => {
    try {
        const { walletAddress } = req.params;
        // First get the on-chain credential
        const credResult = await credentialService_js_1.credentialService.getCredential(walletAddress);
        if (!credResult.success || !credResult.credential) {
            return res.status(404).json({ success: false, error: 'Credential not found' });
        }
        // Generate the W3C VC for this credential
        const expiresAt = new Date(credResult.credential.expiresAt * 1000);
        const vcResult = await vcService_js_1.vcService.createVC({
            holderWallet: walletAddress,
            credentialType: credResult.credential.credentialType,
            credentialPDA: credResult.credential.publicKey,
            sessionData: {}, // We don't have the original session data, so pass empty
            expiresAt,
        });
        if (!vcResult.success) {
            return res.status(500).json({ success: false, error: vcResult.error });
        }
        return res.json({
            success: true,
            verifiableCredential: vcResult.verifiableCredential,
            didDocument: vcResult.didDocument,
            credentialPDA: credResult.credential.publicKey,
            metadataUri: vcResult.metadataUri,
        });
    }
    catch (error) {
        console.error('Get VC error:', error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
});
// POST /api/credentials/verify - Verify a credential
router.post('/verify', (0, validation_js_1.validateBody)(credential_js_1.VerifyCredentialSchema), async (req, res) => {
    try {
        const { userWallet, requiredType } = req.body;
        const result = await credentialService_js_1.credentialService.verifyCredential(userWallet, requiredType);
        return res.json(result);
    }
    catch (error) {
        console.error('Verify credential error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
// POST /api/credentials/issue - Issue a new credential (admin only)
router.post('/issue', auth_js_1.authenticateToken, auth_js_1.requireAdmin, (0, validation_js_1.validateBody)(credential_js_1.IssueCredentialSchema), async (req, res) => {
    try {
        const result = await credentialService_js_1.credentialService.issueCredential(req.body);
        if (!result.success) {
            return res.status(400).json({ error: result.error });
        }
        return res.status(201).json(result);
    }
    catch (error) {
        console.error('Issue credential error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
// POST /api/credentials/refresh - Refresh a credential (admin only)
router.post('/refresh', auth_js_1.authenticateToken, auth_js_1.requireAdmin, (0, validation_js_1.validateBody)(credential_js_1.RefreshCredentialSchema), async (req, res) => {
    try {
        const result = await credentialService_js_1.credentialService.refreshCredential(req.body);
        if (!result.success) {
            return res.status(400).json({ error: result.error });
        }
        return res.json(result);
    }
    catch (error) {
        console.error('Refresh credential error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
// POST /api/credentials/revoke - Revoke a credential (admin only)
router.post('/revoke', auth_js_1.authenticateToken, auth_js_1.requireAdmin, (0, validation_js_1.validateBody)(credential_js_1.RevokeCredentialSchema), async (req, res) => {
    try {
        const result = await credentialService_js_1.credentialService.revokeCredential(req.body);
        if (!result.success) {
            return res.status(400).json({ error: result.error });
        }
        return res.json(result);
    }
    catch (error) {
        console.error('Revoke credential error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
// POST /api/credentials/close - Close a revoked/expired credential (admin only)
router.post('/close', auth_js_1.authenticateToken, auth_js_1.requireAdmin, (0, validation_js_1.validateBody)(credential_js_1.CloseCredentialSchema), async (req, res) => {
    try {
        const result = await credentialService_js_1.credentialService.closeCredential(req.body);
        if (!result.success) {
            return res.status(400).json({ error: result.error });
        }
        return res.json(result);
    }
    catch (error) {
        console.error('Close credential error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
//# sourceMappingURL=credential.js.map