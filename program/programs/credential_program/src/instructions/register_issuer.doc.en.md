# register_issuer.rs - Issuer Registration Documentation

## Overview

The `register_issuer` instruction creates a new CredentialIssuer account. Only the network admin can register issuers, who are then authorized to issue credentials to users.

## Accounts Structure

```rust
#[derive(Accounts)]
pub struct RegisterIssuer<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        mut,
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
        constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin,
        constraint = network.is_active @ CredentialError::NetworkNotActive,
    )]
    pub network: Account<'info, CredentialNetwork>,

    /// CHECK: This is the issuer's wallet address
    pub issuer_authority: UncheckedAccount<'info>,

    #[account(
        init,
        payer = admin,
        space = 8 + CredentialIssuer::INIT_SPACE,
        seeds = [CredentialIssuer::SEED, issuer_authority.key().as_ref()],
        bump,
    )]
    pub issuer: Account<'info, CredentialIssuer>,

    pub system_program: Program<'info, System>,
}
```

## Rust Concepts Explained

### 1. Multiple Constraints

```rust
#[account(
    mut,
    seeds = [CredentialNetwork::SEED],
    bump = network.bump,
    constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin,
    constraint = network.is_active @ CredentialError::NetworkNotActive,
)]
pub network: Account<'info, CredentialNetwork>,
```

**Multiple constraints**: Each `constraint` is checked sequentially. If any fails, the specified error is returned.

**Error syntax `@`**:
```rust
constraint = condition @ CustomError
```
If `condition` is false, return `CustomError`.

### 2. UncheckedAccount

```rust
/// CHECK: This is the issuer's wallet address
pub issuer_authority: UncheckedAccount<'info>,
```

**What is UncheckedAccount?**
- A raw account with no validation
- Must document with `/// CHECK:` comment
- Used when you just need the pubkey, not the data

**Why use it here?**
- We only need the issuer's public key
- The issuer account doesn't need to exist yet
- No account data to deserialize

### 3. Dynamic PDA Seeds

```rust
seeds = [CredentialIssuer::SEED, issuer_authority.key().as_ref()]
```

**Breakdown**:
- `CredentialIssuer::SEED` = `b"issuer"` (static)
- `issuer_authority.key().as_ref()` = 32 bytes of pubkey (dynamic)

This creates a unique PDA for each issuer authority.

### 4. `.as_ref()` Method

```rust
issuer_authority.key().as_ref()
```

**What it does**:
- `key()` returns `Pubkey`
- `as_ref()` converts to `&[u8]` (byte slice)
- Required because seeds must be `&[u8]`

## Handler Function

```rust
pub fn register_issuer(
    ctx: Context<RegisterIssuer>,
    issuer_name: String,
    issuer_uri: String,
) -> Result<()> {
    require!(issuer_name.len() <= 64, CredentialError::NameTooLong);
    require!(issuer_uri.len() <= 200, CredentialError::UriTooLong);

    let issuer = &mut ctx.accounts.issuer;
    let network = &mut ctx.accounts.network;
    let clock = Clock::get()?;

    issuer.authority = ctx.accounts.issuer_authority.key();
    issuer.name = issuer_name;
    issuer.uri = issuer_uri;
    issuer.credentials_issued = 0;
    issuer.active_credentials = 0;
    issuer.revoked_credentials = 0;
    issuer.is_active = true;
    issuer.can_issue_kyc = true;
    issuer.can_issue_accredited = true;
    issuer.registered_at = clock.unix_timestamp;
    issuer.bump = ctx.bumps.issuer;

    // Update network stats
    network.total_issuers += 1;

    emit!(IssuerRegistered {
        authority: issuer.authority,
        name: issuer.name.clone(),
        uri: issuer.uri.clone(),
        timestamp: clock.unix_timestamp,
    });

    msg!("Issuer registered: {}", issuer.name);

    Ok(())
}
```

### Key Operations

#### Input Validation
```rust
require!(issuer_name.len() <= 64, CredentialError::NameTooLong);
require!(issuer_uri.len() <= 200, CredentialError::UriTooLong);
```

#### Default Capabilities
```rust
issuer.can_issue_kyc = true;
issuer.can_issue_accredited = true;
```
New issuers can issue all credential types by default.

#### Network Statistics Update
```rust
network.total_issuers += 1;
```
Tracks total issuers for analytics.

#### String Cloning
```rust
name: issuer.name.clone()
```
`.clone()` creates a copy because `String` doesn't implement `Copy`.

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

// Register issuer
await program.methods
    .registerIssuer(
        "Hub KYC Provider",
        "https://hubkyc.com/did.json"
    )
    .accounts({
        admin: adminWallet.publicKey,
        network: networkPda,
        issuerAuthority: issuerAuthority,
        issuer: issuerPda,
        systemProgram: SystemProgram.programId,
    })
    .rpc();
```

## Authorization Flow

```
┌─────────────────┐
│    Admin        │
│   (signer)      │
└────────┬────────┘
         │ must match
         ▼
┌─────────────────┐
│    Network      │
│  (network.admin)│
└────────┬────────┘
         │ creates
         ▼
┌─────────────────┐
│    Issuer       │
│   (new PDA)     │
└─────────────────┘
```

## Security Considerations

1. **Admin-only**: Only network admin can register issuers
2. **Network must be active**: Prevents registration during pause
3. **One issuer per authority**: PDA seeds ensure uniqueness
4. **Default permissions**: Consider if all types should be enabled by default

## Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `UnauthorizedAdmin` | Caller is not admin | Use admin wallet |
| `NetworkNotActive` | Network is paused | Unpause network first |
| `NameTooLong` | Name > 64 chars | Shorten name |
| `UriTooLong` | URI > 200 chars | Use shorter URI |
| `AccountAlreadyInUse` | Issuer already exists | Use different authority |

## Related Files

- [issuer.rs](../state/issuer.doc.en.md) - Issuer account structure
- [set_issuer_active.rs](./set_issuer_active.doc.en.md) - Enable/disable issuer
- [issue_credential.rs](./issue_credential.doc.en.md) - Issuer creates credentials
