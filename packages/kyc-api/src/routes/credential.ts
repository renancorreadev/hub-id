import { Router, Request, Response } from 'express';
import { credentialService } from '../services/credentialService.js';
import { vcService } from '../services/vcService.js';
import { AuthRequest, authenticateToken, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';
import {
  IssueCredentialSchema,
  VerifyCredentialSchema,
  RefreshCredentialSchema,
  RevokeCredentialSchema,
  CloseCredentialSchema,
} from '../types/credential.js';

const router = Router();

// GET /api/credentials/:walletAddress - Get credential for a wallet
router.get('/:walletAddress', async (req: Request, res: Response) => {
  try {
    const { walletAddress } = req.params;
    const result = await credentialService.getCredential(walletAddress);

    if (!result.success) {
      return res.status(404).json({ error: result.error });
    }

    return res.json(result);
  } catch (error: any) {
    console.error('Get credential error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/credentials/:walletAddress/vc - Get W3C Verifiable Credential for a wallet
router.get('/:walletAddress/vc', async (req: Request, res: Response) => {
  try {
    const { walletAddress } = req.params;

    // First get the on-chain credential
    const credResult = await credentialService.getCredential(walletAddress);

    if (!credResult.success || !credResult.credential) {
      return res.status(404).json({ success: false, error: 'Credential not found' });
    }

    // Generate the W3C VC for this credential
    const expiresAt = new Date(credResult.credential.expiresAt * 1000);
    const vcResult = await vcService.createVC({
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
  } catch (error: any) {
    console.error('Get VC error:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// POST /api/credentials/verify - Verify a credential
router.post('/verify', validateBody(VerifyCredentialSchema), async (req: Request, res: Response) => {
  try {
    const { userWallet, requiredType } = req.body;
    const result = await credentialService.verifyCredential(userWallet, requiredType);
    return res.json(result);
  } catch (error: any) {
    console.error('Verify credential error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/credentials/issue - Issue a new credential (admin only)
router.post(
  '/issue',
  authenticateToken,
  requireAdmin,
  validateBody(IssueCredentialSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const result = await credentialService.issueCredential(req.body);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      return res.status(201).json(result);
    } catch (error: any) {
      console.error('Issue credential error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/credentials/refresh - Refresh a credential (admin only)
router.post(
  '/refresh',
  authenticateToken,
  requireAdmin,
  validateBody(RefreshCredentialSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const result = await credentialService.refreshCredential(req.body);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      return res.json(result);
    } catch (error: any) {
      console.error('Refresh credential error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/credentials/revoke - Revoke a credential (admin only)
router.post(
  '/revoke',
  authenticateToken,
  requireAdmin,
  validateBody(RevokeCredentialSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const result = await credentialService.revokeCredential(req.body);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      return res.json(result);
    } catch (error: any) {
      console.error('Revoke credential error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /api/credentials/close - Close a revoked/expired credential (admin only)
router.post(
  '/close',
  authenticateToken,
  requireAdmin,
  validateBody(CloseCredentialSchema),
  async (req: AuthRequest, res: Response) => {
    try {
      const result = await credentialService.closeCredential(req.body);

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
