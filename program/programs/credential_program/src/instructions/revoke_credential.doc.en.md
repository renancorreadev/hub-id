# revoke_credential.rs - Credential Revocation Documentation

## Overview

The `revoke_credential` instruction marks a credential as revoked. This can be called by either the issuer who created the credential OR the network admin.

## Accounts Structure

```rust
#[derive(Accounts)]
pub struct RevokeCredential<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        mut,
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
    )]
    pub network: Account<'info, CredentialNetwork>,

    #[account(
        mut,
        seeds = [CredentialIssuer::SEED, credential.issuer.as_ref()],
        bump = issuer.bump,
    )]
    pub issuer: Account<'info, CredentialIssuer>,

    /// CHECK: This is just the holder address for PDA derivation
    pub holder: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [UserCredential::SEED, holder.key().as_ref()],
        bump = credential.bump,
        constraint = credential.status == CredentialStatus::Active @ CredentialError::CredentialNotActive,
    )]
    pub credential: Account<'info, UserCredential>,
}
```

## Rust Concepts Explained

### 1. Dynamic PDA Derivation from Account Data

```rust
#[account(
    mut,
    seeds = [CredentialIssuer::SEED, credential.issuer.as_ref()],
    bump = issuer.bump,
)]
pub issuer: Account<'info, CredentialIssuer>,
```

**Critical concept**: The issuer PDA is derived from `credential.issuer`, NOT from the signer.

**Why?** This allows:
- Admin to revoke (signer is admin, but we need issuer account for stats)
- Issuer to revoke (signer matches credential.issuer)

### 2. Dual Authorization Pattern

```rust
let is_issuer = credential.issuer == ctx.accounts.authority.key();
let is_admin = network.admin == ctx.accounts.authority.key();

require!(
    is_issuer || is_admin,
    CredentialError::UnauthorizedIssuer
);
```

Either the original issuer OR the admin can revoke.

### 3. Saturating Subtraction

```rust
issuer.active_credentials = issuer.active_credentials.saturating_sub(1);
network.active_credentials = network.active_credentials.saturating_sub(1);
```

**What is `saturating_sub`?**
- Normal subtraction can overflow: `0 - 1` = panic or wrap
- `saturating_sub(1)` returns `0` if result would be negative
- Prevents underflow bugs

### 4. Clone for Enum

```rust
let previous_status = credential.status.clone() as u8;
```

- `.clone()` creates a copy of the enum
- `as u8` converts to the discriminant value

## Handler Function

```rust
pub fn revoke_credential(
    ctx: Context<RevokeCredential>,
    reason: String,
) -> Result<()> {
    require!(reason.len() <= 200, CredentialError::ReasonTooLong);

    let clock = Clock::get()?;
    let credential = &mut ctx.accounts.credential;
    let issuer = &mut ctx.accounts.issuer;
    let network = &mut ctx.accounts.network;

    // Authorization check
    let is_issuer = credential.issuer == ctx.accounts.authority.key();
    let is_admin = network.admin == ctx.accounts.authority.key();
    require!(is_issuer || is_admin, CredentialError::UnauthorizedIssuer);

    // Store previous status
    let previous_status = credential.status.clone() as u8;

    // Update credential
    credential.status = CredentialStatus::Revoked;
    credential.revocation_reason = reason.clone();

    // Update stats
    issuer.active_credentials = issuer.active_credentials.saturating_sub(1);
    issuer.revoked_credentials += 1;
    network.active_credentials = network.active_credentials.saturating_sub(1);

    // Emit events
    emit!(CredentialRevoked { ... });
    emit!(CredentialStatusChanged { ... });

    Ok(())
}
```

### Key Operations

#### Reason Validation
```rust
require!(reason.len() <= 200, CredentialError::ReasonTooLong);
```

#### Status Update
```rust
credential.status = CredentialStatus::Revoked;
credential.revocation_reason = reason.clone();
```

#### Dual Event Emission
```rust
emit!(CredentialRevoked { ... });
emit!(CredentialStatusChanged { ... });
```

Both events are emitted:
- `CredentialRevoked` - specific revocation details
- `CredentialStatusChanged` - generic status change

## Client Usage (TypeScript)

```typescript
// Derive PDAs
const [networkPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential_network")],
    program.programId
);

const [issuerPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("issuer"), originalIssuerAuthority.toBuffer()],
    program.programId
);

const [credentialPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential"), holderPubkey.toBuffer()],
    program.programId
);

// Revoke as issuer
await program.methods
    .revokeCredential("User requested deletion")
    .accounts({
        authority: issuerWallet.publicKey,
        network: networkPda,
        issuer: issuerPda,
        holder: holderPubkey,
        credential: credentialPda,
    })
    .rpc();

// Or revoke as admin
await program.methods
    .revokeCredential("Fraudulent activity detected")
    .accounts({
        authority: adminWallet.publicKey,  // Admin signer
        network: networkPda,
        issuer: issuerPda,                 // Still need original issuer
        holder: holderPubkey,
        credential: credentialPda,
    })
    .rpc();
```

## Authorization Matrix

| Caller | Can Revoke? | Notes |
|--------|-------------|-------|
| Original Issuer | ✅ | Normal flow |
| Network Admin | ✅ | Emergency/compliance |
| Different Issuer | ❌ | Not authorized |
| Random Wallet | ❌ | Not authorized |

## Revocation Flow

```
┌──────────────────┐
│   Authority      │
│  (issuer/admin)  │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Check Auth      │
│ is_issuer OR     │
│ is_admin         │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Update Credential│
│ status = Revoked │
│ reason = "..."   │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Update Stats    │
│ active_creds -1  │
│ revoked_creds +1 │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Emit Events     │
└──────────────────┘
```

## Security Considerations

1. **Active credential check**: Only active credentials can be revoked
2. **Dual authorization**: Either issuer or admin (flexibility)
3. **Reason required**: For audit trails
4. **Stats atomicity**: All counters updated together
5. **Issuer from credential**: PDA derived from credential data, not signer

## Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `CredentialNotActive` | Already revoked/expired | N/A - already handled |
| `UnauthorizedIssuer` | Wrong authority | Use issuer or admin wallet |
| `ReasonTooLong` | Reason > 200 chars | Shorten reason |
| `AccountNotFound` | Credential doesn't exist | Verify holder address |

## Related Files

- [credential.rs](../state/credential.doc.en.md) - Credential structure
- [close_credential.rs](./close_credential.doc.en.md) - Close after revocation
- [issue_credential.rs](./issue_credential.doc.en.md) - Original issuance
- [events.rs](../events.doc.en.md) - CredentialRevoked event
