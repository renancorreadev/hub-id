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
declare const router: import("express-serve-static-core").Router;
export default router;
//# sourceMappingURL=networkAdmin.d.ts.map