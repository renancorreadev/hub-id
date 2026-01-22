use anchor_lang::prelude::*;

/// Event emitted when the credential network is initialized
#[event]
pub struct NetworkInitialized {
    /// Admin who initialized the network
    pub admin: Pubkey,
    /// Network name
    pub name: String,
    /// Credential fee in lamports
    pub credential_fee_lamports: u64,
    /// Timestamp of initialization
    pub timestamp: i64,
}

/// Event emitted when a new issuer is registered
#[event]
pub struct IssuerRegistered {
    /// Issuer authority public key
    pub authority: Pubkey,
    /// Issuer name
    pub name: String,
    /// Issuer metadata URI
    pub uri: String,
    /// Timestamp of registration
    pub timestamp: i64,
}

/// Event emitted when a credential is issued
#[event]
pub struct CredentialIssued {
    /// Holder's public key (DID subject)
    pub holder: Pubkey,
    /// Issuer's public key
    pub issuer: Pubkey,
    /// Credential PDA
    pub credential_pda: Pubkey,
    /// Type of credential issued
    pub credential_type: u8,
    /// Expiration timestamp
    pub expires_at: i64,
    /// Off-chain metadata URI (W3C VC JSON-LD)
    pub metadata_uri: String,
    /// Timestamp of issuance
    pub timestamp: i64,
}

/// Event emitted when a credential is verified
#[event]
pub struct CredentialVerified {
    /// Holder's public key
    pub holder: Pubkey,
    /// Credential PDA
    pub credential_pda: Pubkey,
    /// Whether the credential is valid
    pub is_valid: bool,
    /// Reason if invalid
    pub reason: String,
    /// Timestamp of verification
    pub timestamp: i64,
}

/// Event emitted when a credential is revoked
#[event]
pub struct CredentialRevoked {
    /// Holder's public key
    pub holder: Pubkey,
    /// Credential PDA
    pub credential_pda: Pubkey,
    /// Authority who revoked (issuer or admin)
    pub revoked_by: Pubkey,
    /// Reason for revocation
    pub reason: String,
    /// Timestamp of revocation
    pub timestamp: i64,
}

/// Event emitted when a credential is refreshed
#[event]
pub struct CredentialRefreshed {
    /// Holder's public key
    pub holder: Pubkey,
    /// Credential PDA
    pub credential_pda: Pubkey,
    /// Issuer who refreshed
    pub refreshed_by: Pubkey,
    /// Previous expiration timestamp
    pub previous_expiry: i64,
    /// New expiration timestamp
    pub new_expiry: i64,
    /// Timestamp of refresh
    pub timestamp: i64,
}

/// Event emitted when a credential status changes
#[event]
pub struct CredentialStatusChanged {
    /// Holder's public key
    pub holder: Pubkey,
    /// Credential PDA
    pub credential_pda: Pubkey,
    /// Previous status (0=Active, 1=Expired, 2=Revoked, 3=Suspended)
    pub previous_status: u8,
    /// New status
    pub new_status: u8,
    /// Timestamp of change
    pub timestamp: i64,
}

/// Event emitted for Transfer Hook verification
#[event]
pub struct TransferVerification {
    /// Source wallet
    pub from: Pubkey,
    /// Destination wallet
    pub to: Pubkey,
    /// Token mint
    pub mint: Pubkey,
    /// Amount being transferred
    pub amount: u64,
    /// Whether transfer was allowed
    pub allowed: bool,
    /// Reason if blocked
    pub reason: String,
    /// Timestamp of verification
    pub timestamp: i64,
}

/// Event emitted when admin is transferred
#[event]
pub struct AdminTransferred {
    /// Previous admin
    pub previous_admin: Pubkey,
    /// New admin
    pub new_admin: Pubkey,
    /// Timestamp
    pub timestamp: i64,
}

/// Event emitted when network status changes
#[event]
pub struct NetworkStatusChanged {
    /// Admin who changed status
    pub admin: Pubkey,
    /// Previous status
    pub previous_status: bool,
    /// New status
    pub new_status: bool,
    /// Timestamp
    pub timestamp: i64,
}

/// Event emitted when issuer status changes
#[event]
pub struct IssuerStatusChanged {
    /// Issuer authority
    pub authority: Pubkey,
    /// Previous status
    pub previous_status: bool,
    /// New status
    pub new_status: bool,
    /// Changed by (admin)
    pub changed_by: Pubkey,
    /// Timestamp
    pub timestamp: i64,
}

/// Event emitted when credential account is closed
#[event]
pub struct CredentialClosed {
    /// Holder's public key
    pub holder: Pubkey,
    /// Credential PDA
    pub credential_pda: Pubkey,
    /// Rent reclaimed in lamports
    pub rent_reclaimed: u64,
    /// Closed by (holder or admin)
    pub closed_by: Pubkey,
    /// Timestamp
    pub timestamp: i64,
}
