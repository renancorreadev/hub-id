"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const kycSessionService_js_1 = require("../services/kycSessionService.js");
const validation_js_1 = require("../middleware/validation.js");
const credential_js_1 = require("../types/credential.js");
const router = (0, express_1.Router)();
// Schema for creating a session
const CreateSessionSchema = zod_1.z.object({
    walletAddress: zod_1.z.string().min(32).max(44),
    credentialType: credential_js_1.CredentialTypeSchema,
});
// POST /api/kyc/session - Create a new KYC session
router.post('/session', (0, validation_js_1.validateBody)(CreateSessionSchema), async (req, res) => {
    try {
        const { walletAddress, credentialType } = req.body;
        const session = kycSessionService_js_1.kycSessionService.createSession(walletAddress, credentialType);
        return res.status(201).json(session);
    }
    catch (error) {
        console.error('Create session error:', error);
        return res.status(500).json({ error: 'Failed to create KYC session' });
    }
});
// GET /api/kyc/session/:sessionId - Get session status
router.get('/session/:sessionId', async (req, res) => {
    try {
        const { sessionId } = req.params;
        const session = kycSessionService_js_1.kycSessionService.getSession(sessionId);
        if (!session) {
            return res.status(404).json({ error: 'Session not found or expired' });
        }
        return res.json({
            sessionId: session.sessionId,
            status: session.status,
            walletAddress: session.walletAddress,
            credentialType: session.credentialType,
            createdAt: session.createdAt,
            expiresAt: session.expiresAt,
            verificationResult: session.verificationResult,
        });
    }
    catch (error) {
        console.error('Get session error:', error);
        return res.status(500).json({ error: 'Failed to get session' });
    }
});
// PUT /api/kyc/session/:sessionId - Update session data
router.put('/session/:sessionId', async (req, res) => {
    try {
        const { sessionId } = req.params;
        const data = req.body;
        // Validate KYC data
        const validationResult = credential_js_1.KycVerificationRequestSchema.partial().safeParse(data);
        if (!validationResult.success) {
            return res.status(400).json({
                error: 'Validation error',
                details: validationResult.error.errors,
            });
        }
        const session = kycSessionService_js_1.kycSessionService.updateSessionData(sessionId, validationResult.data);
        if (!session) {
            return res.status(404).json({ error: 'Session not found or expired' });
        }
        return res.json({
            sessionId: session.sessionId,
            status: session.status,
            walletAddress: session.walletAddress,
            credentialType: session.credentialType,
            createdAt: session.createdAt,
            expiresAt: session.expiresAt,
        });
    }
    catch (error) {
        console.error('Update session error:', error);
        return res.status(500).json({ error: 'Failed to update session' });
    }
});
// POST /api/kyc/session/:sessionId/submit - Submit for verification
router.post('/session/:sessionId/submit', async (req, res) => {
    try {
        const { sessionId } = req.params;
        const result = await kycSessionService_js_1.kycSessionService.processVerification(sessionId);
        if (!result.success) {
            return res.status(400).json({ error: result.error });
        }
        const session = result.session;
        return res.json({
            sessionId: session.sessionId,
            status: session.status,
            walletAddress: session.walletAddress,
            credentialType: session.credentialType,
            verificationResult: {
                passed: session.verificationResult?.passed,
                reason: session.verificationResult?.reason,
                credentialSignature: session.verificationResult?.credentialSignature,
                credentialPDA: session.verificationResult?.credentialPDA,
                holderDid: session.verificationResult?.holderDid,
                metadataUri: session.verificationResult?.metadataUri,
                // Always include W3C VC and DID Document
                verifiableCredential: session.verificationResult?.verifiableCredential,
                didDocument: session.verificationResult?.didDocument,
            },
        });
    }
    catch (error) {
        console.error('Submit verification error:', error);
        return res.status(500).json({ error: 'Failed to process verification' });
    }
});
// POST /api/kyc/session/:sessionId/facial - Submit facial data
const FacialDataSchema = zod_1.z.object({
    imageData: zod_1.z.string().min(100), // Base64 encoded image
    timestamp: zod_1.z.number(),
    deviceInfo: zod_1.z.string().optional(),
});
router.post('/session/:sessionId/facial', (0, validation_js_1.validateBody)(FacialDataSchema), async (req, res) => {
    try {
        const { sessionId } = req.params;
        const { imageData, timestamp, deviceInfo } = req.body;
        const session = kycSessionService_js_1.kycSessionService.getSession(sessionId);
        if (!session) {
            return res.status(404).json({ error: 'Session not found or expired' });
        }
        // Validate base64 image
        if (!imageData.startsWith('data:image/')) {
            return res.status(400).json({ error: 'Invalid image format' });
        }
        // Store facial data in session
        const updatedSession = kycSessionService_js_1.kycSessionService.updateSessionData(sessionId, {
            facialData: {
                imageHash: hashImageData(imageData),
                timestamp,
                deviceInfo,
                verified: true, // In production, integrate with facial recognition service
            },
        });
        if (!updatedSession) {
            return res.status(404).json({ error: 'Session not found or expired' });
        }
        // Perform basic facial validation (placeholder for real facial recognition)
        const facialValid = await validateFacialData(imageData);
        return res.json({
            success: true,
            sessionId,
            facialVerification: {
                valid: facialValid,
                timestamp,
                message: facialValid ? 'Facial verification successful' : 'Facial verification failed',
            },
        });
    }
    catch (error) {
        console.error('Facial verification error:', error);
        return res.status(500).json({ error: 'Failed to process facial data' });
    }
});
// Helper function to hash image data (for storage without keeping full image)
function hashImageData(imageData) {
    // Simple hash - in production use crypto
    let hash = 0;
    for (let i = 0; i < Math.min(imageData.length, 1000); i++) {
        const char = imageData.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return Math.abs(hash).toString(16);
}
// Placeholder for facial validation (integrate with AWS Rekognition, Azure Face, etc.)
async function validateFacialData(imageData) {
    // In production:
    // 1. Detect face in image
    // 2. Ensure only one face is present
    // 3. Check for liveness (anti-spoofing)
    // 4. Store facial embedding for future verification
    // For now, validate image format and minimum size
    const base64Data = imageData.split(',')[1];
    if (!base64Data)
        return false;
    const imageSize = base64Data.length * 0.75; // Approximate decoded size
    return imageSize > 10000; // At least ~10KB image
}
// DELETE /api/kyc/session/:sessionId - Cancel session
router.delete('/session/:sessionId', async (req, res) => {
    try {
        const { sessionId } = req.params;
        const deleted = kycSessionService_js_1.kycSessionService.deleteSession(sessionId);
        if (!deleted) {
            return res.status(404).json({ error: 'Session not found' });
        }
        return res.json({ success: true, message: 'Session cancelled' });
    }
    catch (error) {
        console.error('Delete session error:', error);
        return res.status(500).json({ error: 'Failed to cancel session' });
    }
});
exports.default = router;
//# sourceMappingURL=kyc.js.map