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

import { PublicKey, SystemProgram } from '@solana/web3.js';
import * as anchor from '@coral-xyz/anchor';
import { BN } from '@coral-xyz/anchor';
import { config } from '../config.js';
import IDL_DATA from '../credential_program_idl.json';

const IDL = IDL_DATA as any;

// Response types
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

class NetworkAdminService {
  private connection = config.solana.connection;
  private programId = config.program.credentialProgramId;

  private getProgram(): anchor.Program | null {
    const adminKeypair = config.issuer.keypair; // Using issuer keypair as admin for now
    if (!adminKeypair) return null;

    const wallet = new anchor.Wallet(adminKeypair);
    const provider = new anchor.AnchorProvider(this.connection, wallet, {
      commitment: 'confirmed',
    });

    try {
      return new anchor.Program(IDL as unknown as anchor.Idl, provider);
    } catch (error: any) {
      console.error('[NetworkAdminService] Error creating program:', error.message);
      return null;
    }
  }

  private findNetworkPDA(): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('credential_network')],
      this.programId
    );
  }

  private findIssuerPDA(issuerAuthority: PublicKey): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('issuer'), issuerAuthority.toBuffer()],
      this.programId
    );
  }

  private findCredentialPDA(holder: PublicKey): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [Buffer.from('credential'), holder.toBuffer()],
      this.programId
    );
  }

  /**
   * Get network information
   */
  async getNetworkInfo(): Promise<{ success: boolean; network?: NetworkInfo; error?: string }> {
    try {
      const program = this.getProgram();
      if (!program) {
        return { success: false, error: 'Program not configured' };
      }

      const [networkPDA] = this.findNetworkPDA();
      const networkAccount = await (program.account as any).credentialNetwork.fetch(networkPDA);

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
    } catch (error: any) {
      console.error('[NetworkAdminService] Get network info error:', error);
      return { success: false, error: error.message || 'Failed to get network info' };
    }
  }

  /**
   * Get issuer information
   */
  async getIssuerInfo(issuerAuthority: string): Promise<{ success: boolean; issuer?: IssuerInfo; error?: string }> {
    try {
      const program = this.getProgram();
      if (!program) {
        return { success: false, error: 'Program not configured' };
      }

      const issuerPubkey = new PublicKey(issuerAuthority);
      const [issuerPDA] = this.findIssuerPDA(issuerPubkey);
      const issuerAccount = await (program.account as any).credentialIssuer.fetch(issuerPDA);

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
    } catch (error: any) {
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
  async getAllIssuers(): Promise<{ success: boolean; issuers?: IssuerInfo[]; error?: string }> {
    try {
      const program = this.getProgram();
      if (!program) {
        return { success: false, error: 'Program not configured' };
      }

      const accounts = await (program.account as any).credentialIssuer.all();

      const issuers = accounts.map((acc: any) => ({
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
    } catch (error: any) {
      console.error('[NetworkAdminService] Get all issuers error:', error);
      return { success: false, error: error.message || 'Failed to get issuers' };
    }
  }

  /**
   * Transfer admin to new authority
   */
  async transferAdmin(newAdminAddress: string): Promise<TransferAdminResponse> {
    const program = this.getProgram();
    if (!program) {
      return { success: false, error: 'Admin not configured' };
    }

    const adminKeypair = config.issuer.keypair!;

    try {
      const newAdminPubkey = new PublicKey(newAdminAddress);
      const [networkPDA] = this.findNetworkPDA();

      // Get current admin for response
      const networkAccount = await (program.account as any).credentialNetwork.fetch(networkPDA);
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
    } catch (error: any) {
      console.error('[NetworkAdminService] Transfer admin error:', error);
      return { success: false, error: error.message || 'Failed to transfer admin' };
    }
  }

  /**
   * Set network active status (pause/unpause)
   */
  async setNetworkActive(isActive: boolean): Promise<NetworkStatusResponse> {
    const program = this.getProgram();
    if (!program) {
      return { success: false, error: 'Admin not configured' };
    }

    const adminKeypair = config.issuer.keypair!;

    try {
      const [networkPDA] = this.findNetworkPDA();

      // Get current status for response
      const networkAccount = await (program.account as any).credentialNetwork.fetch(networkPDA);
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
    } catch (error: any) {
      console.error('[NetworkAdminService] Set network active error:', error);
      return { success: false, error: error.message || 'Failed to set network status' };
    }
  }

  /**
   * Set issuer active status (activate/deactivate)
   */
  async setIssuerActive(issuerAuthority: string, isActive: boolean): Promise<IssuerStatusResponse> {
    const program = this.getProgram();
    if (!program) {
      return { success: false, error: 'Admin not configured' };
    }

    const adminKeypair = config.issuer.keypair!;

    try {
      const issuerAuthorityPubkey = new PublicKey(issuerAuthority);
      const [networkPDA] = this.findNetworkPDA();
      const [issuerPDA] = this.findIssuerPDA(issuerAuthorityPubkey);

      // Get current status for response
      const issuerAccount = await (program.account as any).credentialIssuer.fetch(issuerPDA);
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
    } catch (error: any) {
      console.error('[NetworkAdminService] Set issuer active error:', error);
      return { success: false, error: error.message || 'Failed to set issuer status' };
    }
  }

  /**
   * Close a revoked or expired credential (reclaim rent)
   */
  async closeCredential(holderAddress: string): Promise<CloseCredentialResponse> {
    const program = this.getProgram();
    if (!program) {
      return { success: false, error: 'Admin not configured' };
    }

    const adminKeypair = config.issuer.keypair!;

    try {
      const holderPubkey = new PublicKey(holderAddress);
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
    } catch (error: any) {
      console.error('[NetworkAdminService] Close credential error:', error);
      return { success: false, error: error.message || 'Failed to close credential' };
    }
  }

  /**
   * Register a new issuer
   */
  async registerIssuer(
    issuerAuthority: string,
    name: string,
    uri: string
  ): Promise<AdminActionResponse & { issuerPda?: string }> {
    const program = this.getProgram();
    if (!program) {
      return { success: false, error: 'Admin not configured' };
    }

    const adminKeypair = config.issuer.keypair!;

    try {
      const issuerAuthorityPubkey = new PublicKey(issuerAuthority);
      const [networkPDA] = this.findNetworkPDA();
      const [issuerPDA] = this.findIssuerPDA(issuerAuthorityPubkey);

      const tx = await program.methods
        .registerIssuer(name, uri)
        .accounts({
          admin: adminKeypair.publicKey,
          network: networkPDA,
          issuerAuthority: issuerAuthorityPubkey,
          issuer: issuerPDA,
          systemProgram: SystemProgram.programId,
        })
        .signers([adminKeypair])
        .rpc();

      return {
        success: true,
        signature: tx,
        issuerPda: issuerPDA.toString(),
      };
    } catch (error: any) {
      console.error('[NetworkAdminService] Register issuer error:', error);
      return { success: false, error: error.message || 'Failed to register issuer' };
    }
  }

  /**
   * Check if wallet is the network admin
   */
  async isNetworkAdmin(walletAddress: string): Promise<boolean> {
    try {
      const result = await this.getNetworkInfo();
      if (!result.success || !result.network) {
        return false;
      }
      return result.network.admin === walletAddress;
    } catch {
      return false;
    }
  }
}

export const networkAdminService = new NetworkAdminService();
