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

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { networkAdminService } from '../services/networkAdminService.js';
import { authenticateToken, requireAdmin, AuthRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';

const router = Router();

// Validation schemas
const TransferAdminSchema = z.object({
  newAdmin: z.string().min(32).max(44),
});

const SetActiveSchema = z.object({
  isActive: z.boolean(),
});

const RegisterIssuerSchema = z.object({
  issuerAuthority: z.string().min(32).max(44),
  name: z.string().min(1).max(64),
  uri: z.string().max(200),
});

// ============================================================================
// Public Routes (read-only)
// ============================================================================

/**
 * GET /api/network/info
 * Get credential network information
 */
router.get('/info', async (req: Request, res: Response) => {
  try {
    const result = await networkAdminService.getNetworkInfo();

    if (!result.success) {
      return res.status(404).json({ error: result.error });
    }

    return res.json(result);
  } catch (error: any) {
    console.error('Get network info error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/network/issuers
 * Get all registered issuers
 */
router.get('/issuers', async (req: Request, res: Response) => {
  try {
    const result = await networkAdminService.getAllIssuers();

    if (!result.success) {
      return res.status(500).json({ error: result.error });
    }

    return res.json(result);
  } catch (error: any) {
    console.error('Get all issuers error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/network/issuers/:authority
 * Get issuer by authority public key
 */
router.get('/issuers/:authority', async (req: Request, res: Response) => {
  try {
    const { authority } = req.params;
    const result = await networkAdminService.getIssuerInfo(authority);

    if (!result.success) {
      return res.status(404).json({ error: result.error });
    }

    return res.json(result);
  } catch (error: any) {
    console.error('Get issuer info error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/network/admin/check/:wallet
 * Check if wallet is the network admin
 */
router.get('/admin/check/:wallet', async (req: Request, res: Response) => {
  try {
    const { wallet } = req.params;
    const isAdmin = await networkAdminService.isNetworkAdmin(wallet);

    return res.json({ success: true, isAdmin, wallet });
  } catch (error: any) {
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
router.post(
  '/transfer-admin',
  authenticateToken,
  requireAdmin,
  validateBody(TransferAdminSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const { newAdmin } = req.body;
      const result = await networkAdminService.transferAdmin(newAdmin);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      return res.json(result);
    } catch (error: any) {
      console.error('Transfer admin error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
);

/**
 * POST /api/network/set-active
 * Pause or unpause the network
 */
router.post(
  '/set-active',
  authenticateToken,
  requireAdmin,
  validateBody(SetActiveSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const { isActive } = req.body;
      const result = await networkAdminService.setNetworkActive(isActive);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      return res.json(result);
    } catch (error: any) {
      console.error('Set network active error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
);

/**
 * POST /api/network/issuers/:authority/set-active
 * Activate or deactivate an issuer
 */
router.post(
  '/issuers/:authority/set-active',
  authenticateToken,
  requireAdmin,
  validateBody(SetActiveSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const { authority } = req.params;
      const { isActive } = req.body;
      const result = await networkAdminService.setIssuerActive(authority, isActive);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      return res.json(result);
    } catch (error: any) {
      console.error('Set issuer active error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
);

/**
 * POST /api/network/issuers/register
 * Register a new issuer
 */
router.post(
  '/issuers/register',
  authenticateToken,
  requireAdmin,
  validateBody(RegisterIssuerSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const { issuerAuthority, name, uri } = req.body;
      const result = await networkAdminService.registerIssuer(issuerAuthority, name, uri);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      return res.status(201).json(result);
    } catch (error: any) {
      console.error('Register issuer error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
);

/**
 * POST /api/network/credentials/:holder/close
 * Close a revoked or expired credential (reclaim rent)
 */
router.post(
  '/credentials/:holder/close',
  authenticateToken,
  requireAdmin,
  async (req: AuthRequest, res: Response) => {
    try {
      const { holder } = req.params;
      const result = await networkAdminService.closeCredential(holder);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      return res.json(result);
    } catch (error: any) {
      console.error('Close credential error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;
