# issue_credential.rs - Credential Issuance Documentation

## Overview

The `issue_credential` instruction creates a new UserCredential account for a holder. This is the core functionality - after off-chain KYC verification, an issuer calls this to create the on-chain credential.

## Accounts Structure

```rust
#[derive(Accounts)]
pub struct IssueCredential<'info> {
    #[account(mut)]
    pub issuer_authority: Signer<'info>,

    #[account(
        mut,
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
        constraint = network.is_active @ CredentialError::NetworkNotActive,
    )]
    pub network: Account<'info, CredentialNetwork>,

    #[account(
        mut,
        seeds = [CredentialIssuer::SEED, issuer_authority.key().as_ref()],
        bump = issuer.bump,
        constraint = issuer.is_active @ CredentialError::IssuerNotActive,
        constraint = issuer.authority == issuer_authority.key() @ CredentialError::UnauthorizedIssuer,
    )]
    pub issuer: Account<'info, CredentialIssuer>,

    /// CHECK: This is the credential holder's wallet
    pub holder: UncheckedAccount<'info>,

    #[account(
        init,
        payer = issuer_authority,
        space = 8 + UserCredential::INIT_SPACE,
        seeds = [UserCredential::SEED, holder.key().as_ref()],
        bump,
    )]
    pub credential: Account<'info, UserCredential>,

    pub system_program: Program<'info, System>,
}
```

## Rust Concepts Explained

### 1. Dual Verification Pattern

```rust
#[account(
    constraint = issuer.is_active @ CredentialError::IssuerNotActive,
    constraint = issuer.authority == issuer_authority.key() @ CredentialError::UnauthorizedIssuer,
)]
pub issuer: Account<'info, CredentialIssuer>,
```

Two checks:
1. **Issuer account is active** - not deactivated by admin
2. **Signer matches authority** - signer owns the issuer account

### 2. Match Statement for Type Conversion

```rust
let cred_type = match credential_type {
    0 => CredentialType::KycBasic,
    1 => CredentialType::KycFull,
    2 => CredentialType::AccreditedInvestor,
    3 => CredentialType::QualifiedPurchaser,
    4 => CredentialType::BrazilianCpf,
    5 => CredentialType::BrazilianCnpj,
    _ => return Err(CredentialError::InvalidCredentialType.into()),
};
```

**Match exhaustiveness**: The `_` wildcard catches any unhandled values.

**Error conversion**: `.into()` converts `CredentialError` to `Error`.

### 3. Capability Validation

```rust
match cred_type {
    CredentialType::KycBasic | CredentialType::KycFull |
    CredentialType::BrazilianCpf | CredentialType::BrazilianCnpj => {
        require!(ctx.accounts.issuer.can_issue_kyc, CredentialError::IssuerCannotIssueType);
    },
    CredentialType::AccreditedInvestor | CredentialType::QualifiedPurchaser => {
        require!(ctx.accounts.issuer.can_issue_accredited, CredentialError::IssuerCannotIssueType);
    },
}
```

**Pattern matching with `|`**: Multiple variants can match the same arm.

## Handler Function

```rust
pub fn issue_credential(
    ctx: Context<IssueCredential>,
    credential_type: u8,
    expiry_timestamp: i64,
    metadata_uri: String,
) -> Result<()> {
    require!(metadata_uri.len() <= 200, CredentialError::UriTooLong);

    let clock = Clock::get()?;

    // Validate expiry
    require!(
        expiry_timestamp == 0 || expiry_timestamp > clock.unix_timestamp,
        CredentialError::InvalidExpiry
    );

    // Convert and validate credential type
    let cred_type = match credential_type { ... };

    // Validate issuer capabilities
    match cred_type { ... }

    // Set credential fields
    let credential = &mut ctx.accounts.credential;
    credential.holder = ctx.accounts.holder.key();
    credential.issuer = ctx.accounts.issuer_authority.key();
    credential.credential_type = cred_type;
    credential.status = CredentialStatus::Active;
    credential.issued_at = clock.unix_timestamp;
    credential.expires_at = expiry_timestamp;
    credential.last_verified_at = clock.unix_timestamp;
    credential.metadata_uri = metadata_uri.clone();
    credential.revocation_reason = String::new();
    credential.version = 1;
    credential.bump = ctx.bumps.credential;

    // Update statistics
    let issuer = &mut ctx.accounts.issuer;
    let network = &mut ctx.accounts.network;
    issuer.credentials_issued += 1;
    issuer.active_credentials += 1;
    network.total_credentials_issued += 1;
    network.active_credentials += 1;

    emit!(CredentialIssued { ... });

    Ok(())
}
```

### Key Operations

#### Expiry Validation
```rust
require!(
    expiry_timestamp == 0 || expiry_timestamp > clock.unix_timestamp,
    CredentialError::InvalidExpiry
);
```
- `0` means never expires
- Otherwise must be in the future

#### Empty String Creation
```rust
credential.revocation_reason = String::new();
```
`String::new()` creates an empty string.

#### Statistics Updates
```rust
issuer.credentials_issued += 1;
issuer.active_credentials += 1;
network.total_credentials_issued += 1;
network.active_credentials += 1;
```
Both issuer and network stats are updated atomically.

## Client Usage (TypeScript)

```typescript
// Derive PDAs
const [networkPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential_network")],
    program.programId
);

const [issuerPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("issuer"), issuerAuthority.toBuffer()],
    program.programId
);

const [credentialPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential"), holderPubkey.toBuffer()],
    program.programId
);

// Issue credential
await program.methods
    .issueCredential(
        0,                                    // KycBasic
        new BN(Math.floor(Date.now()/1000) + 31536000), // 1 year expiry
        "ipfs://QmXyz..."                     // metadata URI
    )
    .accounts({
        issuerAuthority: issuerWallet.publicKey,
        network: networkPda,
        issuer: issuerPda,
        holder: holderPubkey,
        credential: credentialPda,
        systemProgram: SystemProgram.programId,
    })
    .rpc();
```

## Credential Types

| Value | Type | Description |
|-------|------|-------------|
| 0 | KycBasic | Basic identity verification |
| 1 | KycFull | Full KYC with address + source of funds |
| 2 | AccreditedInvestor | SEC accredited investor status |
| 3 | QualifiedPurchaser | Higher investment threshold |
| 4 | BrazilianCpf | Brazilian individual tax ID verified |
| 5 | BrazilianCnpj | Brazilian company registration verified |

## Issuance Flow

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Off-chain  │     │    Issuer    │     │   On-chain   │
│  KYC Process │────>│   Backend    │────>│  Credential  │
└──────────────┘     └──────────────┘     └──────────────┘
     │                      │                    │
     │ User provides        │ Calls              │ PDA created
     │ documents            │ issue_credential   │ with status=Active
     │                      │                    │
```

## Security Considerations

1. **Network active check**: Prevents issuance when paused
2. **Issuer active check**: Deactivated issuers can't issue
3. **Authority verification**: Only issuer owner can call
4. **Capability validation**: Issuer must have permission for credential type
5. **Expiry validation**: Cannot set past expiry dates
6. **One credential per holder**: PDA ensures uniqueness

## Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `NetworkNotActive` | Network is paused | Wait for unpause |
| `IssuerNotActive` | Issuer is deactivated | Contact admin |
| `UnauthorizedIssuer` | Wrong signer | Use correct authority |
| `IssuerCannotIssueType` | Issuer lacks capability | Request permission |
| `InvalidCredentialType` | Invalid type value | Use 0-5 |
| `InvalidExpiry` | Expiry in past | Use future timestamp or 0 |
| `UriTooLong` | URI > 200 chars | Use shorter URI |
| `AccountAlreadyInUse` | Holder has credential | Revoke first or update |

## Related Files

- [credential.rs](../state/credential.doc.en.md) - Credential account structure
- [verify_credential.rs](./verify_credential.doc.en.md) - Verify credentials
- [revoke_credential.rs](./revoke_credential.doc.en.md) - Revoke credentials
- [refresh_credential.rs](./refresh_credential.doc.en.md) - Extend expiry
