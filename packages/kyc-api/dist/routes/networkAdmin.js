"use strict";
/**
 * Network Admin Routes - Credential Network Administration API
 *
 * These routes handle administrative operations for the Credential Network:
 * - GET  /api/network/info - Get network information
 * - GET  /api/network/issuers - Get all issuers
 * - GET  /api/network/issuers/:authority - Get issuer by authority
 * - POST /api/network/transfer-admin - Transfer admin to new authority
 * - POST /api/network/set-active - Pause/unpause network
 * - POST /api/network/issuers/:authority/set-active - Activate/deactivate issuer
 * - POST /api/network/issuers/register - Register new issuer
 * - POST /api/network/credentials/:holder/close - Close credential (reclaim rent)
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const networkAdminService_js_1 = require("../services/networkAdminService.js");
const auth_js_1 = require("../middleware/auth.js");
const validation_js_1 = require("../middleware/validation.js");
const router = (0, express_1.Router)();
// Validation schemas
const TransferAdminSchema = zod_1.z.object({
    newAdmin: zod_1.z.string().min(32).max(44),
});
const SetActiveSchema = zod_1.z.object({
    isActive: zod_1.z.boolean(),
});
const RegisterIssuerSchema = zod_1.z.object({
    issuerAuthority: zod_1.z.string().min(32).max(44),
    name: zod_1.z.string().min(1).max(64),
    uri: zod_1.z.string().max(200),
});
// ============================================================================
// Public Routes (read-only)
// ============================================================================
/**
 * GET /api/network/info
 * Get credential network information
 */
router.get('/info', async (req, res) => {
    try {
        const result = await networkAdminService_js_1.networkAdminService.getNetworkInfo();
        if (!result.success) {
            return res.status(404).json({ error: result.error });
        }
        return res.json(result);
    }
    catch (error) {
        console.error('Get network info error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
/**
 * GET /api/network/issuers
 * Get all registered issuers
 */
router.get('/issuers', async (req, res) => {
    try {
        const result = await networkAdminService_js_1.networkAdminService.getAllIssuers();
        if (!result.success) {
            return res.status(500).json({ error: result.error });
        }
        return res.json(result);
    }
    catch (error) {
        console.error('Get all issuers error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
/**
 * GET /api/network/issuers/:authority
 * Get issuer by authority public key
 */
router.get('/issuers/:authority', async (req, res) => {
    try {
        const { authority } = req.params;
        const result = await networkAdminService_js_1.networkAdminService.getIssuerInfo(authority);
        if (!result.success) {
            return res.status(404).json({ error: result.error });
        }
        return res.json(result);
    }
    catch (error) {
        console.error('Get issuer info error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
/**
 * GET /api/network/admin/check/:wallet
 * Check if wallet is the network admin
 */
router.get('/admin/check/:wallet', async (req, res) => {
    try {
        const { wallet } = req.params;
        const isAdmin = await networkAdminService_js_1.networkAdminService.isNetworkAdmin(wallet);
        return res.json({ success: true, isAdmin, wallet });
    }
    catch (error) {
        console.error('Check admin error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
// ============================================================================
// Protected Routes (admin only)
// ============================================================================
/**
 * POST /api/network/transfer-admin
 * Transfer admin to new authority
 */
router.post('/transfer-admin', auth_js_1.authenticateToken, auth_js_1.requireAdmin, (0, validation_js_1.validateBody)(TransferAdminSchema), async (req, res) => {
    try {
        const { newAdmin } = req.body;
        const result = await networkAdminService_js_1.networkAdminService.transferAdmin(newAdmin);
        if (!result.success) {
            return res.status(400).json({ error: result.error });
        }
        return res.json(result);
    }
    catch (error) {
        console.error('Transfer admin error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
/**
 * POST /api/network/set-active
 * Pause or unpause the network
 */
router.post('/set-active', auth_js_1.authenticateToken, auth_js_1.requireAdmin, (0, validation_js_1.validateBody)(SetActiveSchema), async (req, res) => {
    try {
        const { isActive } = req.body;
        const result = await networkAdminService_js_1.networkAdminService.setNetworkActive(isActive);
        if (!result.success) {
            return res.status(400).json({ error: result.error });
        }
        return res.json(result);
    }
    catch (error) {
        console.error('Set network active error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
/**
 * POST /api/network/issuers/:authority/set-active
 * Activate or deactivate an issuer
 */
router.post('/issuers/:authority/set-active', auth_js_1.authenticateToken, auth_js_1.requireAdmin, (0, validation_js_1.validateBody)(SetActiveSchema), async (req, res) => {
    try {
        const { authority } = req.params;
        const { isActive } = req.body;
        const result = await networkAdminService_js_1.networkAdminService.setIssuerActive(authority, isActive);
        if (!result.success) {
            return res.status(400).json({ error: result.error });
        }
        return res.json(result);
    }
    catch (error) {
        console.error('Set issuer active error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
/**
 * POST /api/network/issuers/register
 * Register a new issuer
 */
router.post('/issuers/register', auth_js_1.authenticateToken, auth_js_1.requireAdmin, (0, validation_js_1.validateBody)(RegisterIssuerSchema), async (req, res) => {
    try {
        const { issuerAuthority, name, uri } = req.body;
        const result = await networkAdminService_js_1.networkAdminService.registerIssuer(issuerAuthority, name, uri);
        if (!result.success) {
            return res.status(400).json({ error: result.error });
        }
        return res.status(201).json(result);
    }
    catch (error) {
        console.error('Register issuer error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
/**
 * POST /api/network/credentials/:holder/close
 * Close a revoked or expired credential (reclaim rent)
 */
router.post('/credentials/:holder/close', auth_js_1.authenticateToken, auth_js_1.requireAdmin, async (req, res) => {
    try {
        const { holder } = req.params;
        const result = await networkAdminService_js_1.networkAdminService.closeCredential(holder);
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
//# sourceMappingURL=networkAdmin.js.map