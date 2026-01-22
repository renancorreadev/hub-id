"use strict";
/**
 * Admin Routes - Property Management API
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const adminService_js_1 = require("../services/adminService.js");
const config_js_1 = require("../config.js");
const router = (0, express_1.Router)();
// Middleware to verify admin wallet
const verifyAdmin = (req, res, next) => {
    const walletAddress = req.headers['x-wallet-address'];
    if (!walletAddress) {
        return res.status(401).json({ error: 'Wallet address required' });
    }
    if (!adminService_js_1.adminService.isAdminWallet(walletAddress)) {
        return res.status(403).json({ error: 'Unauthorized - Admin access only' });
    }
    next();
};
// Validation schemas
const CreatePropertySchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(50),
    symbol: zod_1.z.string().min(1).max(10),
    decimals: zod_1.z.number().min(0).max(9).optional(),
    totalSupply: zod_1.z.number().min(1),
    details: zod_1.z.object({
        propertyType: zod_1.z.string(),
        location: zod_1.z.string(),
        totalValueUsd: zod_1.z.number().min(0),
        valuePerToken: zod_1.z.number().min(0),
        annualYieldPercent: zod_1.z.number().min(0).max(100),
        propertyAddress: zod_1.z.string(),
        metadataUri: zod_1.z.string().max(500).optional(), // IPFS URI for metadata
    }),
});
const MintTokensSchema = zod_1.z.object({
    propertyMint: zod_1.z.string().min(32).max(44),
    investorWallet: zod_1.z.string().min(32).max(44),
    amount: zod_1.z.number().min(1),
});
const DepositRevenueSchema = zod_1.z.object({
    propertyMint: zod_1.z.string().min(32).max(44),
    epochNumber: zod_1.z.number().min(1),
    amountSol: zod_1.z.number().min(0),
});
// ============================================================================
// Public Routes (no auth required)
// ============================================================================
// GET /api/admin/config - Get admin configuration
router.get('/config', (req, res) => {
    res.json({
        adminWallet: config_js_1.config.admin.walletAddress,
        hubTokenProgramId: config_js_1.config.program.hubTokenProgramId.toString(),
        credentialProgramId: config_js_1.config.program.credentialProgramId.toString(),
        network: config_js_1.config.solana.network,
    });
});
// GET /api/admin/verify/:wallet - Check if wallet is admin
router.get('/verify/:wallet', (req, res) => {
    const { wallet } = req.params;
    const isAdmin = adminService_js_1.adminService.isAdminWallet(wallet);
    res.json({ isAdmin, wallet });
});
// ============================================================================
// Protected Routes (admin only)
// ============================================================================
// Apply admin verification middleware to all routes below
router.use(verifyAdmin);
// GET /api/admin/properties - Get all properties
router.get('/properties', async (req, res) => {
    try {
        const properties = await adminService_js_1.adminService.getProperties();
        res.json({ properties });
    }
    catch (error) {
        console.error('Get properties error:', error);
        res.status(500).json({ error: error.message || 'Failed to fetch properties' });
    }
});
// GET /api/admin/properties/:mint - Get property by mint
router.get('/properties/:mint', async (req, res) => {
    try {
        const { mint } = req.params;
        const property = await adminService_js_1.adminService.getProperty(mint);
        if (!property) {
            return res.status(404).json({ error: 'Property not found' });
        }
        res.json({ property });
    }
    catch (error) {
        console.error('Get property error:', error);
        res.status(500).json({ error: error.message || 'Failed to fetch property' });
    }
});
// POST /api/admin/properties - Create new property
router.post('/properties', async (req, res) => {
    try {
        const validationResult = CreatePropertySchema.safeParse(req.body);
        if (!validationResult.success) {
            return res.status(400).json({
                error: 'Validation error',
                details: validationResult.error.errors,
            });
        }
        const params = validationResult.data;
        const result = await adminService_js_1.adminService.createProperty(params);
        res.status(201).json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        console.error('Create property error:', error);
        res.status(500).json({ error: error.message || 'Failed to create property' });
    }
});
// POST /api/admin/properties/:mint/toggle - Toggle property status
router.post('/properties/:mint/toggle', async (req, res) => {
    try {
        const { mint } = req.params;
        const result = await adminService_js_1.adminService.togglePropertyStatus(mint);
        res.json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        console.error('Toggle property status error:', error);
        res.status(500).json({ error: error.message || 'Failed to toggle property status' });
    }
});
// POST /api/admin/mint - Mint tokens to investor
router.post('/mint', async (req, res) => {
    try {
        const validationResult = MintTokensSchema.safeParse(req.body);
        if (!validationResult.success) {
            return res.status(400).json({
                error: 'Validation error',
                details: validationResult.error.errors,
            });
        }
        const params = validationResult.data;
        const result = await adminService_js_1.adminService.mintTokens(params);
        res.status(201).json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        console.error('Mint tokens error:', error);
        // Check for specific errors
        if (error.message?.includes('KYC') || error.message?.includes('credential')) {
            return res.status(400).json({ error: 'Investor does not have valid KYC credential' });
        }
        res.status(500).json({ error: error.message || 'Failed to mint tokens' });
    }
});
// POST /api/admin/revenue - Deposit revenue
router.post('/revenue', async (req, res) => {
    try {
        const validationResult = DepositRevenueSchema.safeParse(req.body);
        if (!validationResult.success) {
            return res.status(400).json({
                error: 'Validation error',
                details: validationResult.error.errors,
            });
        }
        const params = validationResult.data;
        const result = await adminService_js_1.adminService.depositRevenue(params);
        res.status(201).json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        console.error('Deposit revenue error:', error);
        res.status(500).json({ error: error.message || 'Failed to deposit revenue' });
    }
});
exports.default = router;
//# sourceMappingURL=admin.js.map