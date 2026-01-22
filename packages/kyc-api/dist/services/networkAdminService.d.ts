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
export interface NetworkInfo {
    admin: string;
    name: string;
    credentialFeeLamports: string;
    totalCredentialsIssued: string;
    activeCredentials: string;
    totalIssuers: string;
    isActive: boolean;
    createdAt: number;
}
export interface IssuerInfo {
    publicKey: string;
    authority: string;
    name: string;
    uri: string;
    credentialsIssued: string;
    activeCredentials: string;
    revokedCredentials: string;
    isActive: boolean;
    canIssueKyc: boolean;
    canIssueAccredited: boolean;
    registeredAt: number;
}
export interface AdminActionResponse {
    success: boolean;
    signature?: string;
    error?: string;
}
export interface TransferAdminResponse extends AdminActionResponse {
    previousAdmin?: string;
    newAdmin?: string;
}
export interface NetworkStatusResponse extends AdminActionResponse {
    previousStatus?: boolean;
    newStatus?: boolean;
}
export interface IssuerStatusResponse extends AdminActionResponse {
    issuerAuthority?: string;
    previousStatus?: boolean;
    newStatus?: boolean;
}
export interface CloseCredentialResponse extends AdminActionResponse {
    holder?: string;
    rentReclaimed?: string;
}
declare class NetworkAdminService {
    private connection;
    private programId;
    private getProgram;
    private findNetworkPDA;
    private findIssuerPDA;
    private findCredentialPDA;
    /**
     * Get network information
     */
    getNetworkInfo(): Promise<{
        success: boolean;
        network?: NetworkInfo;
        error?: string;
    }>;
    /**
     * Get issuer information
     */
    getIssuerInfo(issuerAuthority: string): Promise<{
        success: boolean;
        issuer?: IssuerInfo;
        error?: string;
    }>;
    /**
     * Get all issuers
     */
    getAllIssuers(): Promise<{
        success: boolean;
        issuers?: IssuerInfo[];
        error?: string;
    }>;
    /**
     * Transfer admin to new authority
     */
    transferAdmin(newAdminAddress: string): Promise<TransferAdminResponse>;
    /**
     * Set network active status (pause/unpause)
     */
    setNetworkActive(isActive: boolean): Promise<NetworkStatusResponse>;
    /**
     * Set issuer active status (activate/deactivate)
     */
    setIssuerActive(issuerAuthority: string, isActive: boolean): Promise<IssuerStatusResponse>;
    /**
     * Close a revoked or expired credential (reclaim rent)
     */
    closeCredential(holderAddress: string): Promise<CloseCredentialResponse>;
    /**
     * Register a new issuer
     */
    registerIssuer(issuerAuthority: string, name: string, uri: string): Promise<AdminActionResponse & {
        issuerPda?: string;
    }>;
    /**
     * Check if wallet is the network admin
     */
    isNetworkAdmin(walletAddress: string): Promise<boolean>;
}
export declare const networkAdminService: NetworkAdminService;
export {};
//# sourceMappingURL=networkAdminService.d.ts.map