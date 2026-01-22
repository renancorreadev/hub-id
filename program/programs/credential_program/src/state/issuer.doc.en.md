# issuer.rs - Credential Issuer Account Documentation

## Overview

The `issuer.rs` file defines the **CredentialIssuer** account - representing an authorized entity (organization) that can issue credentials to users. Think of issuers as KYC providers like Civic, Jumio, or your own verification service.

## File Structure

```rust
use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace)]
pub struct CredentialIssuer {
    // ... fields
}

impl CredentialIssuer {
    pub const SEED: &'static [u8] = b"issuer";
}
```

## The CredentialIssuer Struct

```rust
#[account]
#[derive(InitSpace)]
pub struct CredentialIssuer {
    /// Issuer authority (wallet that controls this issuer)
    pub authority: Pubkey,

    /// Issuer name (e.g., "Hub KYC Provider")
    #[max_len(64)]
    pub name: String,

    /// Issuer website/info URI
    #[max_len(200)]
    pub uri: String,

    /// Total credentials issued by this issuer
    pub credentials_issued: u64,

    /// Total active credentials
    pub active_credentials: u64,

    /// Total revoked credentials
    pub revoked_credentials: u64,

    /// Is this issuer active/authorized
    pub is_active: bool,

    /// Can issue KYC credentials
    pub can_issue_kyc: bool,

    /// Can issue Accredited Investor credentials
    pub can_issue_accredited: bool,

    /// Registration timestamp
    pub registered_at: i64,

    /// Bump for PDA derivation
    pub bump: u8,
}
```

## Rust Concepts Explained

### 1. Authority vs Issuer

```rust
pub authority: Pubkey,
```

**Important distinction**:
- **Issuer Account (PDA)**: The on-chain data storage account
- **Authority (Pubkey)**: The wallet that controls the issuer

The PDA is derived from the authority:
```rust
seeds = [b"issuer", authority.key().as_ref()]
```

This means each wallet can register as ONE issuer.

### 2. Capability Flags

```rust
pub can_issue_kyc: bool,
pub can_issue_accredited: bool,
```

These boolean flags control what types of credentials an issuer can create:

| Flag | Credential Types Allowed |
|------|-------------------------|
| `can_issue_kyc` | KycBasic, KycFull, BrazilianCpf, BrazilianCnpj |
| `can_issue_accredited` | AccreditedInvestor, QualifiedPurchaser |

**Why separate capabilities?**
- Regulatory requirements differ by credential type
- Some issuers may only be certified for basic KYC
- Accredited investor verification requires special licenses

### 3. Statistics Fields

```rust
pub credentials_issued: u64,   // Total ever issued
pub active_credentials: u64,   // Currently valid
pub revoked_credentials: u64,  // Explicitly revoked
```

**Relationship between counters**:
```
active = issued - revoked - expired
```

These stats enable:
- Issuer reputation tracking
- Analytics dashboards
- Rate limiting (if needed)

### 4. The `is_active` Flag

```rust
pub is_active: bool,
```

**Purpose**: Admin can deactivate issuers

**Use cases**:
- Issuer violated policies
- Issuer's KYC license expired
- Issuer requested deactivation

**Check in instructions**:
```rust
constraint = issuer.is_active @ CredentialError::IssuerNotActive
```

### 5. Account Space Calculation

```
8 bytes   - Anchor discriminator
32 bytes  - authority
68 bytes  - name (4 + 64)
204 bytes - uri (4 + 200)
8 bytes   - credentials_issued
8 bytes   - active_credentials
8 bytes   - revoked_credentials
1 byte    - is_active
1 byte    - can_issue_kyc
1 byte    - can_issue_accredited
8 bytes   - registered_at
1 byte    - bump
─────────────────────────
348 bytes total
```

## Solana Concepts

### PDA Derivation for Issuers

```rust
impl CredentialIssuer {
    pub const SEED: &'static [u8] = b"issuer";
}

// Usage in account constraint:
#[account(
    init,
    payer = admin,
    space = 8 + CredentialIssuer::INIT_SPACE,
    seeds = [CredentialIssuer::SEED, issuer_authority.key().as_ref()],
    bump,
)]
pub issuer: Account<'info, CredentialIssuer>,
```

**Key insight**: The issuer PDA is derived from the authority's pubkey, creating a 1:1 mapping.

### Who Can Create Issuers?

Only the network **admin** can register issuers:

```rust
// In RegisterIssuer accounts:
#[account(
    constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin,
)]
pub network: Account<'info, CredentialNetwork>,
```

This is a gatekeeper pattern - prevents unauthorized parties from becoming issuers.

### Issuer vs Network Admin Permissions

| Action | Network Admin | Issuer Authority |
|--------|--------------|-----------------|
| Register new issuer | ✅ | ❌ |
| Issue credentials | ❌ | ✅ |
| Revoke own credentials | ❌ | ✅ |
| Deactivate issuer | ✅ | ❌ |
| Revoke any credential | ✅ | ❌ |

## Code Examples

### Registering an Issuer (Instruction)

```rust
pub fn register_issuer(
    ctx: Context<RegisterIssuer>,
    issuer_name: String,
    issuer_uri: String,
) -> Result<()> {
    let issuer = &mut ctx.accounts.issuer;

    issuer.authority = ctx.accounts.issuer_authority.key();
    issuer.name = issuer_name;
    issuer.uri = issuer_uri;
    issuer.credentials_issued = 0;
    issuer.active_credentials = 0;
    issuer.revoked_credentials = 0;
    issuer.is_active = true;
    issuer.can_issue_kyc = true;
    issuer.can_issue_accredited = true;
    issuer.registered_at = Clock::get()?.unix_timestamp;
    issuer.bump = ctx.bumps.issuer;

    Ok(())
}
```

### Checking Issuer Capability (in issue_credential)

```rust
// Validate issuer can issue this credential type
match cred_type {
    CredentialType::KycBasic |
    CredentialType::KycFull |
    CredentialType::BrazilianCpf |
    CredentialType::BrazilianCnpj => {
        require!(
            ctx.accounts.issuer.can_issue_kyc,
            CredentialError::IssuerCannotIssueType
        );
    },
    CredentialType::AccreditedInvestor |
    CredentialType::QualifiedPurchaser => {
        require!(
            ctx.accounts.issuer.can_issue_accredited,
            CredentialError::IssuerCannotIssueType
        );
    },
}
```

### Client-Side: Fetching Issuer (TypeScript)

```typescript
// Derive the issuer PDA from authority
const [issuerPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("issuer"), issuerAuthority.toBuffer()],
    program.programId
);

// Fetch the account
const issuer = await program.account.credentialIssuer.fetch(issuerPda);

console.log("Issuer Name:", issuer.name);
console.log("Authority:", issuer.authority.toString());
console.log("Is Active:", issuer.isActive);
console.log("Can Issue KYC:", issuer.canIssueKyc);
console.log("Credentials Issued:", issuer.credentialsIssued.toString());
```

### Listing All Issuers (TypeScript)

```typescript
// Fetch all issuer accounts
const issuers = await program.account.credentialIssuer.all();

// Filter active issuers
const activeIssuers = issuers.filter(i => i.account.isActive);

console.log(`Found ${activeIssuers.length} active issuers`);
activeIssuers.forEach(issuer => {
    console.log(`- ${issuer.account.name}: ${issuer.publicKey.toString()}`);
});
```

## Design Patterns

### URI Field Usage

The `uri` field should point to:

1. **DID Document** (W3C standard):
```json
{
  "@context": "https://www.w3.org/ns/did/v1",
  "id": "did:sol:devnet:ISSUER_PUBKEY",
  "verificationMethod": [{
    "id": "did:sol:devnet:ISSUER_PUBKEY#key-1",
    "type": "Ed25519VerificationKey2020",
    "controller": "did:sol:devnet:ISSUER_PUBKEY",
    "publicKeyMultibase": "..."
  }]
}
```

2. **Organization Metadata**:
```json
{
  "name": "Hub KYC Provider",
  "website": "https://hubkyc.com",
  "logo": "https://hubkyc.com/logo.png",
  "contact": "support@hubkyc.com",
  "certifications": ["ISO 27001", "SOC 2"]
}
```

### Issuer Lifecycle

```
┌─────────────────┐
│   REGISTERED    │  (admin calls register_issuer)
│   is_active=T   │
└────────┬────────┘
         │
         │ can issue credentials
         ▼
┌─────────────────┐
│     ACTIVE      │  (normal operation)
│   is_active=T   │
└────────┬────────┘
         │
         │ admin calls set_issuer_active(false)
         ▼
┌─────────────────┐
│   DEACTIVATED   │  (cannot issue new credentials)
│   is_active=F   │
└─────────────────┘
```

## Related Files

- [network.rs](./network.doc.en.md) - Network where issuers are registered
- [credential.rs](./credential.doc.en.md) - Credentials issued by issuers
- [register_issuer.rs](../instructions/register_issuer.doc.en.md) - Creates issuer accounts
- [set_issuer_active.rs](../instructions/set_issuer_active.doc.en.md) - Activates/deactivates issuers
- [issue_credential.rs](../instructions/issue_credential.doc.en.md) - Issues credentials
