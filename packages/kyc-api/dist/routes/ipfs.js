"use strict";
/**
 * IPFS Routes - Image and Metadata Upload API
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const zod_1 = require("zod");
const ipfsService_js_1 = require("../services/ipfsService.js");
const adminService_js_1 = require("../services/adminService.js");
const router = (0, express_1.Router)();
// Configure multer for memory storage
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB max file size
        files: 10, // Max 10 files at once
    },
    fileFilter: (req, file, cb) => {
        // Allow images and PDFs
        const allowedMimes = [
            'image/jpeg',
            'image/png',
            'image/gif',
            'image/webp',
            'application/pdf',
        ];
        if (allowedMimes.includes(file.mimetype)) {
            cb(null, true);
        }
        else {
            cb(new Error(`Invalid file type: ${file.mimetype}`));
        }
    },
});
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
const CreateMetadataSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(50),
    symbol: zod_1.z.string().min(1).max(10),
    description: zod_1.z.string().min(1).max(2000),
    propertyType: zod_1.z.string(),
    location: zod_1.z.string(),
    propertyAddress: zod_1.z.string(),
    totalValueUsd: zod_1.z.number().min(0),
    valuePerToken: zod_1.z.number().min(0),
    annualYieldPercent: zod_1.z.number().min(0).max(100),
    totalSupply: zod_1.z.number().min(1),
    images: zod_1.z.array(zod_1.z.string()).min(1), // IPFS URIs
    documents: zod_1.z.array(zod_1.z.string()).optional(),
    amenities: zod_1.z.array(zod_1.z.string()).optional(),
    yearBuilt: zod_1.z.number().optional(),
    squareMeters: zod_1.z.number().optional(),
    bedrooms: zod_1.z.number().optional(),
    bathrooms: zod_1.z.number().optional(),
    parkingSpaces: zod_1.z.number().optional(),
});
// ============================================================================
// Public Routes
// ============================================================================
// GET /api/ipfs/status - Check IPFS service status
router.get('/status', (req, res) => {
    res.json({
        configured: ipfsService_js_1.ipfsService.isConfigured(),
        service: 'Pinata',
    });
});
// GET /api/ipfs/gateway/:hash - Get gateway URL for IPFS hash
router.get('/gateway/:hash', (req, res) => {
    const { hash } = req.params;
    const ipfsUri = hash.startsWith('ipfs://') ? hash : `ipfs://${hash}`;
    const gatewayUrl = ipfsService_js_1.ipfsService.getGatewayUrl(ipfsUri);
    res.json({ ipfsUri, gatewayUrl });
});
// GET /api/ipfs/metadata/:hash - Fetch metadata from IPFS
router.get('/metadata/:hash', async (req, res) => {
    try {
        const { hash } = req.params;
        const ipfsUri = hash.startsWith('ipfs://') ? hash : `ipfs://${hash}`;
        const metadata = await ipfsService_js_1.ipfsService.fetchMetadata(ipfsUri);
        if (!metadata) {
            return res.status(404).json({ error: 'Metadata not found' });
        }
        res.json({ metadata });
    }
    catch (error) {
        console.error('Fetch metadata error:', error);
        res.status(500).json({ error: error.message || 'Failed to fetch metadata' });
    }
});
// ============================================================================
// Protected Routes (admin only)
// ============================================================================
// Apply admin verification middleware to all routes below
router.use(verifyAdmin);
// POST /api/ipfs/upload/image - Upload single image
router.post('/upload/image', upload.single('image'), async (req, res) => {
    try {
        if (!ipfsService_js_1.ipfsService.isConfigured()) {
            return res.status(503).json({ error: 'IPFS service not configured' });
        }
        if (!req.file) {
            return res.status(400).json({ error: 'No image file provided' });
        }
        const result = await ipfsService_js_1.ipfsService.uploadFile(req.file.buffer, req.file.originalname, req.file.mimetype);
        res.json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        console.error('Upload image error:', error);
        res.status(500).json({ error: error.message || 'Failed to upload image' });
    }
});
// POST /api/ipfs/upload/images - Upload multiple images
router.post('/upload/images', upload.array('images', 10), async (req, res) => {
    try {
        if (!ipfsService_js_1.ipfsService.isConfigured()) {
            return res.status(503).json({ error: 'IPFS service not configured' });
        }
        const files = req.files;
        if (!files || files.length === 0) {
            return res.status(400).json({ error: 'No image files provided' });
        }
        const results = await Promise.all(files.map((file) => ipfsService_js_1.ipfsService.uploadFile(file.buffer, file.originalname, file.mimetype)));
        res.json({
            success: true,
            count: results.length,
            uploads: results,
        });
    }
    catch (error) {
        console.error('Upload images error:', error);
        res.status(500).json({ error: error.message || 'Failed to upload images' });
    }
});
// POST /api/ipfs/upload/document - Upload document (PDF)
router.post('/upload/document', upload.single('document'), async (req, res) => {
    try {
        if (!ipfsService_js_1.ipfsService.isConfigured()) {
            return res.status(503).json({ error: 'IPFS service not configured' });
        }
        if (!req.file) {
            return res.status(400).json({ error: 'No document file provided' });
        }
        if (req.file.mimetype !== 'application/pdf') {
            return res.status(400).json({ error: 'Only PDF documents are allowed' });
        }
        const result = await ipfsService_js_1.ipfsService.uploadFile(req.file.buffer, req.file.originalname, req.file.mimetype);
        res.json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        console.error('Upload document error:', error);
        res.status(500).json({ error: error.message || 'Failed to upload document' });
    }
});
// POST /api/ipfs/metadata - Create and upload property metadata
router.post('/metadata', async (req, res) => {
    try {
        if (!ipfsService_js_1.ipfsService.isConfigured()) {
            return res.status(503).json({ error: 'IPFS service not configured' });
        }
        const validationResult = CreateMetadataSchema.safeParse(req.body);
        if (!validationResult.success) {
            return res.status(400).json({
                error: 'Validation error',
                details: validationResult.error.errors,
            });
        }
        const input = validationResult.data;
        const result = await ipfsService_js_1.ipfsService.createPropertyMetadata(input);
        res.json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        console.error('Create metadata error:', error);
        res.status(500).json({ error: error.message || 'Failed to create metadata' });
    }
});
// POST /api/ipfs/upload/json - Upload raw JSON
router.post('/upload/json', async (req, res) => {
    try {
        if (!ipfsService_js_1.ipfsService.isConfigured()) {
            return res.status(503).json({ error: 'IPFS service not configured' });
        }
        const { data, name } = req.body;
        if (!data || typeof data !== 'object') {
            return res.status(400).json({ error: 'Invalid JSON data' });
        }
        const result = await ipfsService_js_1.ipfsService.uploadJson(data, name || 'data.json');
        res.json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        console.error('Upload JSON error:', error);
        res.status(500).json({ error: error.message || 'Failed to upload JSON' });
    }
});
// DELETE /api/ipfs/unpin/:hash - Unpin content from IPFS
router.delete('/unpin/:hash', async (req, res) => {
    try {
        if (!ipfsService_js_1.ipfsService.isConfigured()) {
            return res.status(503).json({ error: 'IPFS service not configured' });
        }
        const { hash } = req.params;
        const success = await ipfsService_js_1.ipfsService.unpin(hash);
        if (success) {
            res.json({ success: true, message: 'Content unpinned' });
        }
        else {
            res.status(500).json({ error: 'Failed to unpin content' });
        }
    }
    catch (error) {
        console.error('Unpin error:', error);
        res.status(500).json({ error: error.message || 'Failed to unpin content' });
    }
});
// GET /api/ipfs/pins - List pinned content
router.get('/pins', async (req, res) => {
    try {
        if (!ipfsService_js_1.ipfsService.isConfigured()) {
            return res.status(503).json({ error: 'IPFS service not configured' });
        }
        const { name, status } = req.query;
        const pins = await ipfsService_js_1.ipfsService.listPins({
            name: name,
            status: status,
        });
        res.json({ pins });
    }
    catch (error) {
        console.error('List pins error:', error);
        res.status(500).json({ error: error.message || 'Failed to list pins' });
    }
});
exports.default = router;
//# sourceMappingURL=ipfs.js.map