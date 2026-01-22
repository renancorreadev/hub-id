use anchor_lang::prelude::*;

pub mod error;
pub mod events;
pub mod instructions;
pub mod state;

use instructions::*;

declare_id!("FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt");

/// Hub Credential Protocol
///
/// A decentralized KYC/Verifiable Credentials system for Real Estate Tokenization.
/// Implements W3C DID and Verifiable Credentials standards on Solana.
///
/// ## Features
/// - On-chain credential storage with W3C VC compatibility
/// - DID:sol method support (did:sol:network:pubkey)
/// - Multiple credential types (KYC, Accredited Investor, etc.)
/// - Issuer authorization system
/// - Credential revocation and refresh
/// - Integration with Token-2022 Transfer Hooks
/// - Full event emission for indexing
///
/// ## DID Format
/// This program uses the `did:sol` method:
/// - `did:sol:devnet:<pubkey>` for devnet
/// - `did:sol:mainnet-beta:<pubkey>` for mainnet
///
/// ## Verifiable Credential Metadata
/// The `metadata_uri` field should point to a W3C VC JSON-LD document:
/// ```json
/// {
///   "@context": ["https://www.w3.org/2018/credentials/v1"],
///   "type": ["VerifiableCredential", "KYCCredential"],
///   "issuer": "did:sol:devnet:<issuer_pubkey>",
///   "credentialSubject": {
///     "id": "did:sol:devnet:<holder_pubkey>",
///     "kycLevel": "basic"
///   }
/// }
/// ```
#[program]
pub mod credential_program {
    use super::*;

    /// Initialize the credential network configuration
    /// Only called once by the protocol admin
    ///
    /// # Arguments
    /// * `network_name` - Human readable network name (max 64 chars)
    /// * `credential_fee_lamports` - Fee charged for credential operations
    ///
    /// # Events
    /// Emits `NetworkInitialized` event
    pub fn initialize_network(
        ctx: Context<InitializeNetwork>,
        network_name: String,
        credential_fee_lamports: u64,
    ) -> Result<()> {
        instructions::initialize_network(ctx, network_name, credential_fee_lamports)
    }

    /// Register a new credential issuer
    /// Issuers can issue credentials to users after off-chain KYC verification
    ///
    /// # Arguments
    /// * `issuer_name` - Organization name (max 64 chars)
    /// * `issuer_uri` - URI to issuer metadata/DID document (max 200 chars)
    ///
    /// # Events
    /// Emits `IssuerRegistered` event
    pub fn register_issuer(
        ctx: Context<RegisterIssuer>,
        issuer_name: String,
        issuer_uri: String,
    ) -> Result<()> {
        instructions::register_issuer(ctx, issuer_name, issuer_uri)
    }

    /// Issue a W3C Verifiable Credential to a wallet
    /// Called by authorized issuers after off-chain KYC verification
    ///
    /// # Arguments
    /// * `credential_type` - Type of credential (0-5, see CredentialType enum)
    /// * `expiry_timestamp` - Unix timestamp when credential expires (0 = never)
    /// * `metadata_uri` - URI to W3C VC JSON-LD document (IPFS/Arweave)
    ///
    /// # Events
    /// Emits `CredentialIssued` event
    ///
    /// # DID Integration
    /// The holder's DID is automatically derived as:
    /// `did:sol:<network>:<holder_pubkey>`
    pub fn issue_credential(
        ctx: Context<IssueCredential>,
        credential_type: u8,
        expiry_timestamp: i64,
        metadata_uri: String,
    ) -> Result<()> {
        instructions::issue_credential(ctx, credential_type, expiry_timestamp, metadata_uri)
    }

    /// Verify a credential on-chain
    /// Used by Transfer Hooks to verify holder credentials before transfers
    ///
    /// # Events
    /// Emits `CredentialVerified` event with validity status
    ///
    /// # Returns
    /// Updates `last_verified_at` timestamp
    pub fn verify_credential(ctx: Context<VerifyCredential>) -> Result<()> {
        instructions::verify_credential(ctx)
    }

    /// Revoke a credential
    /// Can be called by the original issuer or network admin
    ///
    /// # Arguments
    /// * `reason` - Reason for revocation (max 200 chars)
    ///
    /// # Events
    /// Emits `CredentialRevoked` and `CredentialStatusChanged` events
    pub fn revoke_credential(ctx: Context<RevokeCredential>, reason: String) -> Result<()> {
        instructions::revoke_credential(ctx, reason)
    }

    /// Refresh/renew a credential
    /// Extends expiry without requiring full re-verification
    ///
    /// # Arguments
    /// * `new_expiry_timestamp` - New expiration timestamp
    ///
    /// # Events
    /// Emits `CredentialRefreshed` event
    pub fn refresh_credential(
        ctx: Context<RefreshCredential>,
        new_expiry_timestamp: i64,
    ) -> Result<()> {
        instructions::refresh_credential(ctx, new_expiry_timestamp)
    }

    /// Transfer network admin to a new authority
    /// Only current admin can call this
    ///
    /// # Events
    /// Emits `AdminTransferred` event
    pub fn transfer_admin(ctx: Context<TransferAdmin>) -> Result<()> {
        instructions::transfer_admin(ctx)
    }

    /// Pause or unpause the network
    /// Only admin can call this
    ///
    /// # Arguments
    /// * `is_active` - New network status
    ///
    /// # Events
    /// Emits `NetworkStatusChanged` event
    pub fn set_network_active(ctx: Context<SetNetworkActive>, is_active: bool) -> Result<()> {
        instructions::set_network_active(ctx, is_active)
    }

    /// Activate or deactivate an issuer
    /// Only admin can call this
    ///
    /// # Arguments
    /// * `issuer_authority` - The issuer's authority pubkey
    /// * `is_active` - New issuer status
    ///
    /// # Events
    /// Emits `IssuerStatusChanged` event
    pub fn set_issuer_active(
        ctx: Context<SetIssuerActive>,
        issuer_authority: Pubkey,
        is_active: bool,
    ) -> Result<()> {
        instructions::set_issuer_active(ctx, issuer_authority, is_active)
    }

    /// Close a revoked or expired credential account
    /// Reclaims rent to the authority (holder or admin)
    ///
    /// # Events
    /// Emits `CredentialClosed` event
    pub fn close_credential(ctx: Context<CloseCredential>) -> Result<()> {
        instructions::close_credential(ctx)
    }
}
