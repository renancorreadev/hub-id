"use strict";
/**
 * Admin Service - Property Management for Hub Token Program
 *
 * This service handles administrative operations:
 * - Create property mints
 * - Mint tokens to investors
 * - Deposit revenue
 * - Manage properties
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
exports.adminService = void 0;
const anchor = __importStar(require("@coral-xyz/anchor"));
const anchor_1 = require("@coral-xyz/anchor");
const web3_js_1 = require("@solana/web3.js");
const spl_token_1 = require("@solana/spl-token");
const config_js_1 = require("../config.js");
const hub_token_program_json_1 = __importDefault(require("../hub_token_program.json"));
// Program constants
const PROPERTY_STATE_SEED = Buffer.from('property_state');
const EXTRA_ACCOUNT_METAS_SEED = Buffer.from('extra_account_metas');
const REVENUE_VAULT_SEED = Buffer.from('revenue_vault');
const REVENUE_EPOCH_SEED = Buffer.from('revenue_epoch');
const CREDENTIAL_SEED = Buffer.from('credential');
// Hub Credential Program ID
const HUB_CREDENTIAL_PROGRAM_ID = config_js_1.config.program.credentialProgramId;
class AdminService {
    connection;
    program = null;
    constructor() {
        this.connection = config_js_1.config.solana.connection;
    }
    getProgram() {
        if (!this.program) {
            const issuerKeypair = config_js_1.config.issuer.keypair;
            if (!issuerKeypair) {
                throw new Error('Issuer keypair not configured');
            }
            const wallet = {
                publicKey: issuerKeypair.publicKey,
                signTransaction: async (tx) => {
                    tx.sign(issuerKeypair);
                    return tx;
                },
                signAllTransactions: async (txs) => {
                    txs.forEach(tx => tx.sign(issuerKeypair));
                    return txs;
                },
            };
            const provider = new anchor.AnchorProvider(this.connection, wallet, { commitment: 'confirmed' });
            this.program = new anchor.Program(hub_token_program_json_1.default, provider);
        }
        return this.program;
    }
    /**
     * Verify admin wallet authorization
     */
    isAdminWallet(walletAddress) {
        return walletAddress === config_js_1.config.admin.walletAddress;
    }
    /**
     * Create a new property mint
     */
    async createProperty(params) {
        const program = this.getProgram();
        const issuerKeypair = config_js_1.config.issuer.keypair;
        // Generate new mint keypair
        const mintKeypair = web3_js_1.Keypair.generate();
        // Derive PropertyState PDA
        const [propertyStatePDA] = web3_js_1.PublicKey.findProgramAddressSync([PROPERTY_STATE_SEED, mintKeypair.publicKey.toBuffer()], program.programId);
        // Derive ExtraAccountMetaList PDA
        const [extraAccountMetaListPDA] = web3_js_1.PublicKey.findProgramAddressSync([EXTRA_ACCOUNT_METAS_SEED, mintKeypair.publicKey.toBuffer()], program.programId);
        // Convert PropertyDetails to program format
        const programDetails = {
            propertyType: params.details.propertyType,
            location: params.details.location,
            totalValueUsd: new anchor_1.BN(params.details.totalValueUsd),
            valuePerToken: new anchor_1.BN(Math.floor(params.details.valuePerToken * 1e6)), // 6 decimals
            annualYieldPercent: params.details.annualYieldPercent * 100, // basis points
            propertyAddress: params.details.propertyAddress,
            metadataUri: params.details.metadataUri || '', // IPFS metadata URI
        };
        console.log('Creating property mint...');
        console.log('  Mint:', mintKeypair.publicKey.toString());
        console.log('  PropertyState:', propertyStatePDA.toString());
        console.log('  ExtraAccountMetas:', extraAccountMetaListPDA.toString());
        const signature = await program.methods
            .createPropertyMint(params.name, params.symbol, params.decimals || 6, new anchor_1.BN(params.totalSupply), programDetails)
            .accounts({
            authority: issuerKeypair.publicKey,
            mint: mintKeypair.publicKey,
            propertyState: propertyStatePDA,
            extraAccountMetaList: extraAccountMetaListPDA,
            tokenProgram: spl_token_1.TOKEN_2022_PROGRAM_ID,
            systemProgram: web3_js_1.SystemProgram.programId,
        })
            .signers([issuerKeypair, mintKeypair])
            .rpc();
        console.log('Property created! Signature:', signature);
        return {
            mint: mintKeypair.publicKey.toString(),
            propertyState: propertyStatePDA.toString(),
            signature,
        };
    }
    /**
     * Mint tokens to an investor (requires investor to have valid KYC credential)
     */
    async mintTokens(params) {
        const program = this.getProgram();
        const issuerKeypair = config_js_1.config.issuer.keypair;
        const mintPubkey = new web3_js_1.PublicKey(params.propertyMint);
        const investorPubkey = new web3_js_1.PublicKey(params.investorWallet);
        // Derive PropertyState PDA
        const [propertyStatePDA] = web3_js_1.PublicKey.findProgramAddressSync([PROPERTY_STATE_SEED, mintPubkey.toBuffer()], program.programId);
        // Derive investor's credential PDA
        const [investorCredentialPDA] = web3_js_1.PublicKey.findProgramAddressSync([CREDENTIAL_SEED, investorPubkey.toBuffer()], HUB_CREDENTIAL_PROGRAM_ID);
        // Get investor's associated token account
        const investorTokenAccount = (0, spl_token_1.getAssociatedTokenAddressSync)(mintPubkey, investorPubkey, false, spl_token_1.TOKEN_2022_PROGRAM_ID);
        console.log('Minting tokens...');
        console.log('  Mint:', mintPubkey.toString());
        console.log('  Investor:', investorPubkey.toString());
        console.log('  Amount:', params.amount);
        console.log('  Token Account:', investorTokenAccount.toString());
        console.log('  Credential:', investorCredentialPDA.toString());
        const signature = await program.methods
            .mintPropertyTokens(new anchor_1.BN(params.amount))
            .accounts({
            authority: issuerKeypair.publicKey,
            investor: investorPubkey,
            propertyState: propertyStatePDA,
            mint: mintPubkey,
            investorTokenAccount: investorTokenAccount,
            investorCredential: investorCredentialPDA,
            tokenProgram: spl_token_1.TOKEN_2022_PROGRAM_ID,
            associatedTokenProgram: spl_token_1.ASSOCIATED_TOKEN_PROGRAM_ID,
            systemProgram: web3_js_1.SystemProgram.programId,
        })
            .signers([issuerKeypair])
            .rpc();
        console.log('Tokens minted! Signature:', signature);
        return {
            signature,
            tokenAccount: investorTokenAccount.toString(),
        };
    }
    /**
     * Deposit revenue for distribution to token holders
     */
    async depositRevenue(params) {
        const program = this.getProgram();
        const issuerKeypair = config_js_1.config.issuer.keypair;
        const mintPubkey = new web3_js_1.PublicKey(params.propertyMint);
        const amountLamports = new anchor_1.BN(params.amountSol * web3_js_1.LAMPORTS_PER_SOL);
        // Derive PropertyState PDA
        const [propertyStatePDA] = web3_js_1.PublicKey.findProgramAddressSync([PROPERTY_STATE_SEED, mintPubkey.toBuffer()], program.programId);
        // Derive Revenue Vault PDA
        const [revenueVaultPDA] = web3_js_1.PublicKey.findProgramAddressSync([REVENUE_VAULT_SEED, mintPubkey.toBuffer()], program.programId);
        // Derive Revenue Epoch PDA
        const epochBuffer = Buffer.alloc(8);
        epochBuffer.writeBigUInt64LE(BigInt(params.epochNumber));
        const [revenueEpochPDA] = web3_js_1.PublicKey.findProgramAddressSync([REVENUE_EPOCH_SEED, mintPubkey.toBuffer(), epochBuffer], program.programId);
        console.log('Depositing revenue...');
        console.log('  Property:', mintPubkey.toString());
        console.log('  Epoch:', params.epochNumber);
        console.log('  Amount:', params.amountSol, 'SOL');
        console.log('  Revenue Vault:', revenueVaultPDA.toString());
        console.log('  Revenue Epoch:', revenueEpochPDA.toString());
        const signature = await program.methods
            .depositRevenue(new anchor_1.BN(params.epochNumber), amountLamports)
            .accounts({
            authority: issuerKeypair.publicKey,
            propertyState: propertyStatePDA,
            mint: mintPubkey,
            revenueVault: revenueVaultPDA,
            revenueEpoch: revenueEpochPDA,
            systemProgram: web3_js_1.SystemProgram.programId,
        })
            .signers([issuerKeypair])
            .rpc();
        console.log('Revenue deposited! Signature:', signature);
        return {
            signature,
            revenueVault: revenueVaultPDA.toString(),
            revenueEpoch: revenueEpochPDA.toString(),
        };
    }
    /**
     * Get all properties from the program
     */
    async getProperties() {
        const program = this.getProgram();
        try {
            const accounts = await program.account.propertyState.all();
            return accounts.map((acc) => ({
                mint: acc.account.mint.toString(),
                name: acc.account.propertyName,
                symbol: acc.account.propertySymbol,
                authority: acc.account.authority.toString(),
                totalSupply: acc.account.totalSupply.toString(),
                circulatingSupply: acc.account.circulatingSupply.toString(),
                isActive: acc.account.isActive,
                details: {
                    propertyType: acc.account.details.propertyType,
                    location: acc.account.details.location,
                    totalValueUsd: acc.account.details.totalValueUsd.toNumber(),
                    valuePerToken: acc.account.details.valuePerToken.toNumber() / 1e6,
                    annualYieldPercent: acc.account.details.annualYieldPercent / 100,
                    propertyAddress: acc.account.details.propertyAddress,
                    metadataUri: acc.account.details.metadataUri || '',
                },
                createdAt: acc.account.createdAt.toNumber(),
                metadataUri: acc.account.details.metadataUri || '',
            }));
        }
        catch (error) {
            console.error('Error fetching properties:', error);
            return [];
        }
    }
    /**
     * Get property by mint address
     */
    async getProperty(mintAddress) {
        const program = this.getProgram();
        const mintPubkey = new web3_js_1.PublicKey(mintAddress);
        const [propertyStatePDA] = web3_js_1.PublicKey.findProgramAddressSync([PROPERTY_STATE_SEED, mintPubkey.toBuffer()], program.programId);
        try {
            const account = await program.account.propertyState.fetch(propertyStatePDA);
            return {
                mint: account.mint.toString(),
                name: account.propertyName,
                symbol: account.propertySymbol,
                authority: account.authority.toString(),
                totalSupply: account.totalSupply.toString(),
                circulatingSupply: account.circulatingSupply.toString(),
                isActive: account.isActive,
                details: {
                    propertyType: account.details.propertyType,
                    location: account.details.location,
                    totalValueUsd: account.details.totalValueUsd.toNumber(),
                    valuePerToken: account.details.valuePerToken.toNumber() / 1e6,
                    annualYieldPercent: account.details.annualYieldPercent / 100,
                    propertyAddress: account.details.propertyAddress,
                    metadataUri: account.details.metadataUri || '',
                },
                createdAt: account.createdAt.toNumber(),
                metadataUri: account.details.metadataUri || '',
            };
        }
        catch (error) {
            console.error('Error fetching property:', error);
            return null;
        }
    }
    /**
     * Toggle property active status
     */
    async togglePropertyStatus(mintAddress) {
        const program = this.getProgram();
        const issuerKeypair = config_js_1.config.issuer.keypair;
        const mintPubkey = new web3_js_1.PublicKey(mintAddress);
        const [propertyStatePDA] = web3_js_1.PublicKey.findProgramAddressSync([PROPERTY_STATE_SEED, mintPubkey.toBuffer()], program.programId);
        const signature = await program.methods
            .togglePropertyStatus()
            .accounts({
            authority: issuerKeypair.publicKey,
            propertyState: propertyStatePDA,
            mint: mintPubkey,
        })
            .signers([issuerKeypair])
            .rpc();
        // Fetch new status
        const account = await program.account.propertyState.fetch(propertyStatePDA);
        return {
            signature,
            isActive: account.isActive,
        };
    }
}
exports.adminService = new AdminService();
//# sourceMappingURL=adminService.js.map