import { IssueCredentialInput, RefreshCredentialInput, RevokeCredentialInput, CloseCredentialInput, CredentialResponse, VerificationResponse, CloseCredentialResponse } from '../types/credential.js';
export declare class CredentialService {
    private connection;
    private programId;
    private getProgram;
    private findCredentialPDA;
    private findNetworkPDA;
    private findIssuerPDA;
    issueCredential(input: IssueCredentialInput): Promise<CredentialResponse>;
    verifyCredential(userWallet: string, requiredType?: string): Promise<VerificationResponse>;
    refreshCredential(input: RefreshCredentialInput): Promise<CredentialResponse>;
    revokeCredential(input: RevokeCredentialInput): Promise<CredentialResponse>;
    getCredential(userWallet: string): Promise<CredentialResponse>;
    /**
     * Close a revoked or expired credential account
     * Reclaims rent to the authority (holder or admin)
     */
    closeCredential(input: CloseCredentialInput): Promise<CloseCredentialResponse>;
}
export declare const credentialService: CredentialService;
//# sourceMappingURL=credentialService.d.ts.map