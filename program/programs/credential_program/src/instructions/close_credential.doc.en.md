# close_credential.rs - Credential Closure Documentation

## Overview

The `close_credential` instruction closes a credential account, reclaiming the rent to the authority. Only revoked or expired credentials can be closed - this prevents accidental deletion of valid credentials.

## Accounts Structure

```rust
#[derive(Accounts)]
pub struct CloseCredential<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
    )]
    pub network: Account<'info, CredentialNetwork>,

    /// CHECK: This is the credential holder
    pub holder: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [UserCredential::SEED, holder.key().as_ref()],
        bump = credential.bump,
        close = authority,
    )]
    pub credential: Account<'info, UserCredential>,
}
```

## Rust Concepts Explained

### 1. The `close` Attribute

```rust
#[account(
    mut,
    seeds = [...],
    bump = credential.bump,
    close = authority,  // This is the magic
)]
pub credential: Account<'info, UserCredential>,
```

**What `close = authority` does**:
1. Transfers all lamports from `credential` to `authority`
2. Sets account data to zero
3. Sets account owner to system program
4. Marks account as uninitialized

This happens automatically at the end of the instruction.

### 2. Network Reference Without Constraints

```rust
#[account(
    seeds = [CredentialNetwork::SEED],
    bump = network.bump,
)]
pub network: Account<'info, CredentialNetwork>,
```

Network is referenced but NOT `mut` - only read to check admin status.

## Handler Function

```rust
pub fn close_credential(ctx: Context<CloseCredential>) -> Result<()> {
    let credential = &ctx.accounts.credential;
    let network = &ctx.accounts.network;
    let authority = ctx.accounts.authority.key();

    // Only holder or admin can close
    let is_holder = authority == credential.holder;
    let is_admin = authority == network.admin;

    require!(
        is_holder || is_admin,
        CredentialError::UnauthorizedAdmin
    );

    // Can only close revoked or expired credentials
    let clock = Clock::get()?;
    let is_revoked = credential.status == CredentialStatus::Revoked;
    let is_expired = credential.is_expired(clock.unix_timestamp);

    require!(
        is_revoked || is_expired,
        CredentialError::CredentialStillActive
    );

    let rent_reclaimed = ctx.accounts.credential.to_account_info().lamports();

    emit!(CredentialClosed {
        holder: credential.holder,
        credential_pda: ctx.accounts.credential.key(),
        rent_reclaimed,
        closed_by: authority,
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Credential closed: holder={}, rent_reclaimed={}",
        credential.holder,
        rent_reclaimed
    );

    Ok(())
}
```

### Key Operations

#### Dual Authorization
```rust
let is_holder = authority == credential.holder;
let is_admin = authority == network.admin;

require!(is_holder || is_admin, CredentialError::UnauthorizedAdmin);
```

Either holder or admin can close.

#### Status Validation
```rust
let is_revoked = credential.status == CredentialStatus::Revoked;
let is_expired = credential.is_expired(clock.unix_timestamp);

require!(is_revoked || is_expired, CredentialError::CredentialStillActive);
```

**Important**: Uses the `is_expired()` method which checks:
- `expires_at > 0` (has expiry)
- `current_timestamp > expires_at` (is past expiry)

#### Rent Calculation
```rust
let rent_reclaimed = ctx.accounts.credential.to_account_info().lamports();
```

Gets current lamport balance before closure.

## Client Usage (TypeScript)

```typescript
// Derive PDAs
const [networkPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential_network")],
    program.programId
);

const [credentialPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential"), holderPubkey.toBuffer()],
    program.programId
);

// Close as holder
await program.methods
    .closeCredential()
    .accounts({
        authority: holderWallet.publicKey,
        network: networkPda,
        holder: holderPubkey,
        credential: credentialPda,
    })
    .rpc();

// Or close as admin
await program.methods
    .closeCredential()
    .accounts({
        authority: adminWallet.publicKey,
        network: networkPda,
        holder: holderPubkey,
        credential: credentialPda,
    })
    .rpc();
```

## Closure Matrix

| Status | Can Close? |
|--------|------------|
| Active + Not Expired | ❌ No |
| Active + Expired | ✅ Yes |
| Revoked | ✅ Yes |
| Suspended | ❌ No (needs revoke first) |

## Closure Flow

```
┌───────────────────┐
│   Credential      │
│  (revoked/expired)│
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│  Check Authority  │
│ holder OR admin   │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│  Check Status     │
│ revoked OR expired│
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│  Emit Event       │
│ (rent amount)     │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│  Anchor Close     │
│ (auto lamport    │
│  transfer)        │
└───────────────────┘
```

## Why Close Credentials?

1. **Reclaim rent**: ~0.003 SOL per credential
2. **Privacy**: Remove on-chain record
3. **Cleanup**: Reduce indexer data
4. **GDPR compliance**: "Right to be forgotten"

## Rent Economics

```
Credential size: ~508 bytes
Rent per byte: ~0.00000696 SOL
Total rent: ~0.0035 SOL per credential

1000 credentials = 3.5 SOL locked
Closing reclaims this SOL
```

## Security Considerations

1. **Status check**: Cannot close active credentials
2. **Authorization**: Only holder or admin
3. **Irreversible**: Once closed, data is gone
4. **Event emitted**: Full audit trail

## Bulk Closure (Admin)

```typescript
// Get all closable credentials
const credentials = await program.account.userCredential.all();
const clock = await connection.getBlockTime(await connection.getSlot());

const closable = credentials.filter(c =>
    c.account.status.revoked ||
    (c.account.expiresAt.toNumber() > 0 &&
     clock > c.account.expiresAt.toNumber())
);

// Build close instructions
const instructions = await Promise.all(
    closable.map(async (cred) => {
        const [credPda] = PublicKey.findProgramAddressSync(
            [Buffer.from("credential"), cred.account.holder.toBuffer()],
            program.programId
        );
        return program.methods
            .closeCredential()
            .accounts({
                authority: adminWallet.publicKey,
                network: networkPda,
                holder: cred.account.holder,
                credential: credPda,
            })
            .instruction();
    })
);

// Execute in batches
// ...
```

## Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `UnauthorizedAdmin` | Not holder or admin | Use correct wallet |
| `CredentialStillActive` | Credential not revoked/expired | Revoke first or wait |
| `AccountNotFound` | Already closed | N/A |

## Related Files

- [credential.rs](../state/credential.doc.en.md) - Credential structure
- [revoke_credential.rs](./revoke_credential.doc.en.md) - Makes closable
- [verify_credential.rs](./verify_credential.doc.en.md) - Checks expiry
- [events.rs](../events.doc.en.md) - CredentialClosed event
