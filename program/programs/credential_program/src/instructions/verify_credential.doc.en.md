# verify_credential.rs - Credential Verification Documentation

## Overview

The `verify_credential` instruction checks if a holder's credential is valid. This is used by the Transfer Hook to verify KYC status before allowing token transfers.

## Accounts Structure

```rust
#[derive(Accounts)]
pub struct VerifyCredential<'info> {
    /// CHECK: This is just the holder address for PDA derivation
    pub holder: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [UserCredential::SEED, holder.key().as_ref()],
        bump = credential.bump,
    )]
    pub credential: Account<'info, UserCredential>,
}
```

## Rust Concepts Explained

### 1. Minimal Account Requirements

```rust
pub holder: UncheckedAccount<'info>,
pub credential: Account<'info, UserCredential>,
```

**Why so simple?**
- No signer required (anyone can verify)
- No admin/issuer checks
- Just needs holder for PDA derivation and credential to read

### 2. Mutable for Timestamp Update

```rust
#[account(mut)]
pub credential: Account<'info, UserCredential>,
```

The credential is `mut` because we update `last_verified_at`.

## Handler Function

```rust
pub fn verify_credential(ctx: Context<VerifyCredential>) -> Result<()> {
    let credential = &mut ctx.accounts.credential;
    let clock = Clock::get()?;

    let mut is_valid = true;
    let mut reason = String::new();

    // Check if credential is active
    if credential.status != CredentialStatus::Active {
        is_valid = false;
        reason = format!("Credential status is {:?}", credential.status);
    }

    // Check expiry
    if is_valid && credential.expires_at > 0 && clock.unix_timestamp > credential.expires_at {
        is_valid = false;
        reason = "Credential has expired".to_string();
    }

    // Update last verified timestamp
    credential.last_verified_at = clock.unix_timestamp;

    // Emit verification event
    emit!(CredentialVerified {
        holder: ctx.accounts.holder.key(),
        credential_pda: credential.key(),
        is_valid,
        reason: reason.clone(),
        timestamp: clock.unix_timestamp,
    });

    // Return error if not valid
    if !is_valid {
        if credential.expires_at > 0 && clock.unix_timestamp > credential.expires_at {
            return Err(CredentialError::CredentialExpired.into());
        }
        return Err(CredentialError::CredentialNotActive.into());
    }

    msg!("Credential verified: holder={}, valid={}", credential.holder, is_valid);

    Ok(())
}
```

### Key Operations

#### Status Check
```rust
if credential.status != CredentialStatus::Active {
    is_valid = false;
    reason = format!("Credential status is {:?}", credential.status);
}
```

Uses `format!` macro with `{:?}` (debug format) because `CredentialStatus` derives `Debug`.

#### Expiry Check
```rust
if is_valid && credential.expires_at > 0 && clock.unix_timestamp > credential.expires_at {
    is_valid = false;
    reason = "Credential has expired".to_string();
}
```

Short-circuit evaluation:
- `is_valid &&` - only check if still valid
- `expires_at > 0 &&` - skip if never expires

#### Timestamp Update
```rust
credential.last_verified_at = clock.unix_timestamp;
```

Always update, even if invalid (for tracking purposes).

#### Event Before Error
```rust
emit!(CredentialVerified { ... });

if !is_valid {
    return Err(...);
}
```

Event is emitted first, then error is returned. This ensures indexers can track failed verifications.

## Helper Function

```rust
/// Helper function for CPI calls from other programs (like Transfer Hook)
pub fn is_credential_valid(credential: &UserCredential, current_timestamp: i64) -> bool {
    credential.is_valid(current_timestamp)
}
```

**Purpose**: Allows other programs to check validity without calling the instruction.

**CPI (Cross-Program Invocation)**: When one program calls another.

## Client Usage (TypeScript)

```typescript
// Derive PDAs
const [credentialPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential"), holderPubkey.toBuffer()],
    program.programId
);

// Verify credential
try {
    await program.methods
        .verifyCredential()
        .accounts({
            holder: holderPubkey,
            credential: credentialPda,
        })
        .rpc();
    console.log("Credential is valid!");
} catch (error) {
    console.log("Credential is invalid:", error.message);
}
```

## Verification Flow

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Transfer   │     │   Verify     │     │   Result     │
│    Request   │────>│  Credential  │────>│              │
└──────────────┘     └──────────────┘     └──────────────┘
                           │
                           ├── Status == Active?
                           │
                           ├── Not Expired?
                           │
                           └── Update last_verified_at
```

## Transfer Hook Integration

In a Token-2022 Transfer Hook program:

```rust
// In transfer hook execute
pub fn execute(ctx: Context<Execute>) -> Result<()> {
    // Load sender credential
    let sender_credential = UserCredential::try_deserialize(
        &mut &ctx.accounts.sender_credential.data.borrow()[..]
    )?;

    // Check validity
    let clock = Clock::get()?;
    if !sender_credential.is_valid(clock.unix_timestamp) {
        return Err(TransferHookError::InvalidSenderCredential.into());
    }

    // Do the same for receiver...

    Ok(())
}
```

## Security Considerations

1. **No access control**: Anyone can verify (intentional)
2. **Read-only except timestamp**: Cannot modify credential status
3. **Always updates timestamp**: Tracks verification attempts
4. **Returns error for invalid**: Prevents silent failures

## Verification Results

| Status | Expiry | Result |
|--------|--------|--------|
| Active | Not expired / 0 | ✅ Valid |
| Active | Expired | ❌ CredentialExpired |
| Expired | Any | ❌ CredentialNotActive |
| Revoked | Any | ❌ CredentialNotActive |
| Suspended | Any | ❌ CredentialNotActive |

## Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `CredentialExpired` | Credential past expiry | Refresh credential |
| `CredentialNotActive` | Status is not Active | Issue new credential |
| `AccountNotFound` | No credential for holder | Issue credential first |

## Related Files

- [credential.rs](../state/credential.doc.en.md) - Credential structure with `is_valid()` method
- [issue_credential.rs](./issue_credential.doc.en.md) - Creates credentials
- [refresh_credential.rs](./refresh_credential.doc.en.md) - Extends expiry
- [events.rs](../events.doc.en.md) - CredentialVerified event
