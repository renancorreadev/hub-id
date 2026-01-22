"use strict";
/**
 * Network Admin Service - Credential Network Administration
 *
 * This service handles administrative operations for the Credential Network:
 * - Transfer admin to new authority
 * - Pause/unpause network
 * - Activate/deactivate issuers
 * - Close expired/revoked credentials
 * - Get network and issuer information
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.networkAdminService = void 0;
const web3_js_1 = require("@solana/web3.js");
const anchor = __importStar(require("@coral-xyz/anchor"));
const config_js_1 = require("../config.js");
const credential_program_idl_json_1 = __importDefault(require("../credential_program_idl.json"));
const IDL = credential_program_idl_json_1.default;
class NetworkAdminService {
    connection = config_js_1.config.solana.connection;
    programId = config_js_1.config.program.credentialProgramId;
    getProgram() {
        const adminKeypair = config_js_1.config.issuer.keypair; // Using issuer keypair as admin for now
        if (!adminKeypair)
            return null;
        const wallet = new anchor.Wallet(adminKeypair);
        const provider = new anchor.AnchorProvider(this.connection, wallet, {
            commitment: 'confirmed',
        });
        try {
            return new anchor.Program(IDL, provider);
        }
        catch (error) {
            console.error('[NetworkAdminService] Error creating program:', error.message);
            return null;
        }
    }
    findNetworkPDA() {
        return web3_js_1.PublicKey.findProgramAddressSync([Buffer.from('credential_network')], this.programId);
    }
    findIssuerPDA(issuerAuthority) {
        return web3_js_1.PublicKey.findProgramAddressSync([Buffer.from('issuer'), issuerAuthority.toBuffer()], this.programId);
    }
    findCredentialPDA(holder) {
        return web3_js_1.PublicKey.findProgramAddressSync([Buffer.from('credential'), holder.toBuffer()], this.programId);
    }
    /**
     * Get network information
     */
    async getNetworkInfo() {
        try {
            const program = this.getProgram();
            if (!program) {
                return { success: false, error: 'Program not configured' };
            }
            const [networkPDA] = this.findNetworkPDA();
            const networkAccount = await program.account.credentialNetwork.fetch(networkPDA);
            return {
                success: true,
                network: {
                    admin: networkAccount.admin.toString(),
                    name: networkAccount.name,
                    credentialFeeLamports: networkAccount.credentialFeeLamports.toString(),
                    totalCredentialsIssued: networkAccount.totalCredentialsIssued.toString(),
                    activeCredentials: networkAccount.activeCredentials.toString(),
                    totalIssuers: networkAccount.totalIssuers.toString(),
                    isActive: networkAccount.isActive,
                    createdAt: networkAccount.createdAt.toNumber(),
                },
            };
        }
        catch (error) {
            console.error('[NetworkAdminService] Get network info error:', error);
            return { success: false, error: error.message || 'Failed to get network info' };
        }
    }
    /**
     * Get issuer information
     */
    async getIssuerInfo(issuerAuthority) {
        try {
            const program = this.getProgram();
            if (!program) {
                return { success: false, error: 'Program not configured' };
            }
            const issuerPubkey = new web3_js_1.PublicKey(issuerAuthority);
            const [issuerPDA] = this.findIssuerPDA(issuerPubkey);
            const issuerAccount = await program.account.credentialIssuer.fetch(issuerPDA);
            return {
                success: true,
                issuer: {
                    publicKey: issuerPDA.toString(),
                    authority: issuerAccount.authority.toString(),
                    name: issuerAccount.name,
                    uri: issuerAccount.uri,
                    credentialsIssued: issuerAccount.credentialsIssued.toString(),
                    activeCredentials: issuerAccount.activeCredentials.toString(),
                    revokedCredentials: issuerAccount.revokedCredentials.toString(),
                    isActive: issuerAccount.isActive,
                    canIssueKyc: issuerAccount.canIssueKyc,
                    canIssueAccredited: issuerAccount.canIssueAccredited,
                    registeredAt: issuerAccount.registeredAt.toNumber(),
                },
            };
        }
        catch (error) {
            if (error.message?.includes('Account does not exist')) {
                return { success: false, error: 'Issuer not found' };
            }
            console.error('[NetworkAdminService] Get issuer info error:', error);
            return { success: false, error: error.message || 'Failed to get issuer info' };
        }
    }
    /**
     * Get all issuers
     */
    async getAllIssuers() {
        try {
            const program = this.getProgram();
            if (!program) {
                return { success: false, error: 'Program not configured' };
            }
            const accounts = await program.account.credentialIssuer.all();
            const issuers = accounts.map((acc) => ({
                publicKey: acc.publicKey.toString(),
                authority: acc.account.authority.toString(),
                name: acc.account.name,
                uri: acc.account.uri,
                credentialsIssued: acc.account.credentialsIssued.toString(),
                activeCredentials: acc.account.activeCredentials.toString(),
                revokedCredentials: acc.account.revokedCredentials.toString(),
                isActive: acc.account.isActive,
                canIssueKyc: acc.account.canIssueKyc,
                canIssueAccredited: acc.account.canIssueAccredited,
                registeredAt: acc.account.registeredAt.toNumber(),
            }));
            return { success: true, issuers };
        }
        catch (error) {
            console.error('[NetworkAdminService] Get all issuers error:', error);
            return { success: false, error: error.message || 'Failed to get issuers' };
        }
    }
    /**
     * Transfer admin to new authority
     */
    async transferAdmin(newAdminAddress) {
        const program = this.getProgram();
        if (!program) {
            return { success: false, error: 'Admin not configured' };
        }
        const adminKeypair = config_js_1.config.issuer.keypair;
        try {
            const newAdminPubkey = new web3_js_1.PublicKey(newAdminAddress);
            const [networkPDA] = this.findNetworkPDA();
            // Get current admin for response
            const networkAccount = await program.account.credentialNetwork.fetch(networkPDA);
            const previousAdmin = networkAccount.admin.toString();
            const tx = await program.methods
                .transferAdmin()
                .accounts({
                admin: adminKeypair.publicKey,
                newAdmin: newAdminPubkey,
                network: networkPDA,
            })
                .signers([adminKeypair])
                .rpc();
            return {
                success: true,
                signature: tx,
                previousAdmin,
                newAdmin: newAdminAddress,
            };
        }
        catch (error) {
            console.error('[NetworkAdminService] Transfer admin error:', error);
            return { success: false, error: error.message || 'Failed to transfer admin' };
        }
    }
    /**
     * Set network active status (pause/unpause)
     */
    async setNetworkActive(isActive) {
        const program = this.getProgram();
        if (!program) {
            return { success: false, error: 'Admin not configured' };
        }
        const adminKeypair = config_js_1.config.issuer.keypair;
        try {
            const [networkPDA] = this.findNetworkPDA();
            // Get current status for response
            const networkAccount = await program.account.credentialNetwork.fetch(networkPDA);
            const previousStatus = networkAccount.isActive;
            const tx = await program.methods
                .setNetworkActive(isActive)
                .accounts({
                admin: adminKeypair.publicKey,
                network: networkPDA,
            })
                .signers([adminKeypair])
                .rpc();
            return {
                success: true,
                signature: tx,
                previousStatus,
                newStatus: isActive,
            };
        }
        catch (error) {
            console.error('[NetworkAdminService] Set network active error:', error);
            return { success: false, error: error.message || 'Failed to set network status' };
        }
    }
    /**
     * Set issuer active status (activate/deactivate)
     */
    async setIssuerActive(issuerAuthority, isActive) {
        const program = this.getProgram();
        if (!program) {
            return { success: false, error: 'Admin not configured' };
        }
        const adminKeypair = config_js_1.config.issuer.keypair;
        try {
            const issuerAuthorityPubkey = new web3_js_1.PublicKey(issuerAuthority);
            const [networkPDA] = this.findNetworkPDA();
            const [issuerPDA] = this.findIssuerPDA(issuerAuthorityPubkey);
            // Get current status for response
            const issuerAccount = await program.account.credentialIssuer.fetch(issuerPDA);
            const previousStatus = issuerAccount.isActive;
            const tx = await program.methods
                .setIssuerActive(issuerAuthorityPubkey, isActive)
                .accounts({
                admin: adminKeypair.publicKey,
                network: networkPDA,
                issuer: issuerPDA,
            })
                .signers([adminKeypair])
                .rpc();
            return {
                success: true,
                signature: tx,
                issuerAuthority,
                previousStatus,
                newStatus: isActive,
            };
        }
        catch (error) {
            console.error('[NetworkAdminService] Set issuer active error:', error);
            return { success: false, error: error.message || 'Failed to set issuer status' };
        }
    }
    /**
     * Close a revoked or expired credential (reclaim rent)
     */
    async closeCredential(holderAddress) {
        const program = this.getProgram();
        if (!program) {
            return { success: false, error: 'Admin not configured' };
        }
        const adminKeypair = config_js_1.config.issuer.keypair;
        try {
            const holderPubkey = new web3_js_1.PublicKey(holderAddress);
            const [networkPDA] = this.findNetworkPDA();
            const [credentialPDA] = this.findCredentialPDA(holderPubkey);
            // Get credential account info for rent calculation
            const credentialAccountInfo = await this.connection.getAccountInfo(credentialPDA);
            const rentReclaimed = credentialAccountInfo?.lamports.toString() || '0';
            const tx = await program.methods
                .closeCredential()
                .accounts({
                authority: adminKeypair.publicKey,
                network: networkPDA,
                holder: holderPubkey,
                credential: credentialPDA,
            })
                .signers([adminKeypair])
                .rpc();
            return {
                success: true,
                signature: tx,
                holder: holderAddress,
                rentReclaimed,
            };
        }
        catch (error) {
            console.error('[NetworkAdminService] Close credential error:', error);
            return { success: false, error: error.message || 'Failed to close credential' };
        }
    }
    /**
     * Register a new issuer
     */
    async registerIssuer(issuerAuthority, name, uri) {
        const program = this.getProgram();
        if (!program) {
            return { success: false, error: 'Admin not configured' };
        }
        const adminKeypair = config_js_1.config.issuer.keypair;
        try {
            const issuerAuthorityPubkey = new web3_js_1.PublicKey(issuerAuthority);
            const [networkPDA] = this.findNetworkPDA();
            const [issuerPDA] = this.findIssuerPDA(issuerAuthorityPubkey);
            const tx = await program.methods
                .registerIssuer(name, uri)
                .accounts({
                admin: adminKeypair.publicKey,
                network: networkPDA,
                issuerAuthority: issuerAuthorityPubkey,
                issuer: issuerPDA,
                systemProgram: web3_js_1.SystemProgram.programId,
            })
                .signers([adminKeypair])
                .rpc();
            return {
                success: true,
                signature: tx,
                issuerPda: issuerPDA.toString(),
            };
        }
        catch (error) {
            console.error('[NetworkAdminService] Register issuer error:', error);
            return { success: false, error: error.message || 'Failed to register issuer' };
        }
    }
    /**
     * Check if wallet is the network admin
     */
    async isNetworkAdmin(walletAddress) {
        try {
            const result = await this.getNetworkInfo();
            if (!result.success || !result.network) {
                return false;
            }
            return result.network.admin === walletAddress;
        }
        catch {
            return false;
        }
    }
}
exports.networkAdminService = new NetworkAdminService();
//# sourceMappingURL=networkAdminService.js.map