/**
 * Admin Service - Property Management for Hub Token Program
 *
 * This service handles administrative operations:
 * - Create property mints
 * - Mint tokens to investors
 * - Deposit revenue
 * - Manage properties
 */
export interface PropertyDetails {
    propertyType: string;
    location: string;
    totalValueUsd: number;
    valuePerToken: number;
    annualYieldPercent: number;
    propertyAddress: string;
    metadataUri?: string;
}
export interface CreatePropertyParams {
    name: string;
    symbol: string;
    decimals?: number;
    totalSupply: number;
    details: PropertyDetails;
}
export interface MintTokensParams {
    propertyMint: string;
    investorWallet: string;
    amount: number;
}
export interface DepositRevenueParams {
    propertyMint: string;
    epochNumber: number;
    amountSol: number;
}
export interface PropertyInfo {
    mint: string;
    name: string;
    symbol: string;
    authority: string;
    totalSupply: string;
    circulatingSupply: string;
    isActive: boolean;
    details: PropertyDetails;
    createdAt: number;
    metadataUri?: string;
}
declare class AdminService {
    private connection;
    private program;
    constructor();
    private getProgram;
    /**
     * Verify admin wallet authorization
     */
    isAdminWallet(walletAddress: string): boolean;
    /**
     * Create a new property mint
     */
    createProperty(params: CreatePropertyParams): Promise<{
        mint: string;
        propertyState: string;
        signature: string;
    }>;
    /**
     * Mint tokens to an investor (requires investor to have valid KYC credential)
     */
    mintTokens(params: MintTokensParams): Promise<{
        signature: string;
        tokenAccount: string;
    }>;
    /**
     * Deposit revenue for distribution to token holders
     */
    depositRevenue(params: DepositRevenueParams): Promise<{
        signature: string;
        revenueVault: string;
        revenueEpoch: string;
    }>;
    /**
     * Get all properties from the program
     */
    getProperties(): Promise<PropertyInfo[]>;
    /**
     * Get property by mint address
     */
    getProperty(mintAddress: string): Promise<PropertyInfo | null>;
    /**
     * Toggle property active status
     */
    togglePropertyStatus(mintAddress: string): Promise<{
        signature: string;
        isActive: boolean;
    }>;
}
export declare const adminService: AdminService;
export {};
//# sourceMappingURL=adminService.d.ts.map