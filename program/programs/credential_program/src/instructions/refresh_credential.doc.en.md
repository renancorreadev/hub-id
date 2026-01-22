# refresh_credential.rs - Credential Refresh Documentation

## Overview

The `refresh_credential` instruction extends a credential's expiry date. Only the original issuer can refresh credentials they issued - this allows renewal without requiring full re-verification.

## Accounts Structure

```rust
#[derive(Accounts)]
pub struct RefreshCredential<'info> {
    #[account(mut)]
    pub issuer_authority: Signer<'info>,

    #[account(
        seeds = [CredentialIssuer::SEED, issuer_authority.key().as_ref()],
        bump = issuer.bump,
        constraint = issuer.is_active @ CredentialError::IssuerNotActive,
        constraint = issuer.authority == issuer_authority.key() @ CredentialError::UnauthorizedIssuer,
    )]
    pub issuer: Account<'info, CredentialIssuer>,

    /// CHECK: This is just the holder address for PDA derivation
    pub holder: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [UserCredential::SEED, holder.key().as_ref()],
        bump = credential.bump,
        constraint = credential.issuer == issuer_authority.key() @ CredentialError::UnauthorizedIssuer,
    )]
    pub credential: Account<'info, UserCredential>,
}
```

## Rust Concepts Explained

### 1. Issuer Ownership Check

```rust
constraint = credential.issuer == issuer_authority.key() @ CredentialError::UnauthorizedIssuer
```

**Important**: Only the original issuer who created the credential can refresh it. Admin cannot refresh.

### 2. No Network Required

Unlike other instructions, refresh doesn't need the network account because:
- No network-wide stats change
- No admin override allowed
- Simpler, faster transaction

## Handler Function

```rust
pub fn refresh_credential(
    ctx: Context<RefreshCredential>,
    new_expiry_timestamp: i64,
) -> Result<()> {
    let clock = Clock::get()?;
    let credential = &mut ctx.accounts.credential;

    // Validate new expiry
    require!(
        new_expiry_timestamp == 0 || new_expiry_timestamp > clock.unix_timestamp,
        CredentialError::InvalidExpiry
    );

    // Can only refresh Active or Expired credentials
    require!(
        credential.status == CredentialStatus::Active ||
        credential.status == CredentialStatus::Expired,
        CredentialError::CredentialRevoked
    );

    // Store previous expiry
    let previous_expiry = credential.expires_at;

    // Update credential
    credential.status = CredentialStatus::Active;
    credential.expires_at = new_expiry_timestamp;
    credential.last_verified_at = clock.unix_timestamp;

    emit!(CredentialRefreshed {
        holder: ctx.accounts.holder.key(),
        credential_pda: credential.key(),
        refreshed_by: ctx.accounts.issuer_authority.key(),
        previous_expiry,
        new_expiry: new_expiry_timestamp,
        timestamp: clock.unix_timestamp,
    });

    Ok(())
}
```

### Key Operations

#### Status Restriction
```rust
require!(
    credential.status == CredentialStatus::Active ||
    credential.status == CredentialStatus::Expired,
    CredentialError::CredentialRevoked
);
```

Can refresh:
- **Active** - extend before expiry
- **Expired** - renew after expiry

Cannot refresh:
- **Revoked** - must issue new credential
- **Suspended** - must unsuspend first

#### Status Reactivation
```rust
credential.status = CredentialStatus::Active;
```

If credential was `Expired`, it becomes `Active` again.

#### Timestamp Update
```rust
credential.last_verified_at = clock.unix_timestamp;
```

Acts as implicit verification.

## Client Usage (TypeScript)

```typescript
// Derive PDAs
const [issuerPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("issuer"), issuerAuthority.toBuffer()],
    program.programId
);

const [credentialPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential"), holderPubkey.toBuffer()],
    program.programId
);

// Refresh for 1 year
const oneYearFromNow = Math.floor(Date.now() / 1000) + 31536000;

await program.methods
    .refreshCredential(new BN(oneYearFromNow))
    .accounts({
        issuerAuthority: issuerWallet.publicKey,
        issuer: issuerPda,
        holder: holderPubkey,
        credential: credentialPda,
    })
    .rpc();

// Or set to never expire
await program.methods
    .refreshCredential(new BN(0))
    .accounts({ ... })
    .rpc();
```

## Refresh vs Re-issue

| Aspect | Refresh | Re-issue |
|--------|---------|----------|
| Creates new account | ❌ | ✅ (need revoke first) |
| Changes expiry | ✅ | ✅ |
| Changes type | ❌ | ✅ |
| Changes issuer | ❌ | ✅ |
| Updates metadata_uri | ❌ | ✅ |
| Rent cost | None | New rent |
| Who can do it | Original issuer | Any issuer |

## Refresh Flow

```
┌──────────────┐
│   Issuer     │
│  (original)  │
└──────┬───────┘
       │
       ▼
┌──────────────┐     ┌──────────────┐
│   Status?    │────>│  Revoked?    │──> Error
└──────┬───────┘     └──────────────┘
       │ Active/Expired
       ▼
┌──────────────┐
│ Set Status   │
│ = Active     │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ Update Expiry│
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ Emit Event   │
└──────────────┘
```

## Security Considerations

1. **Issuer-only**: Admin cannot refresh (prevents unauthorized extension)
2. **Original issuer**: Must be the same issuer who created it
3. **Issuer must be active**: Deactivated issuers can't refresh
4. **Revoked cannot refresh**: Must issue new credential instead
5. **Future expiry required**: Cannot set past dates

## Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `UnauthorizedIssuer` | Not original issuer | Use correct issuer |
| `IssuerNotActive` | Issuer deactivated | Contact admin |
| `CredentialRevoked` | Status is Revoked | Issue new credential |
| `InvalidExpiry` | Expiry in past | Use future timestamp or 0 |

## Use Cases

1. **Annual renewal**: KYC credentials often expire yearly
2. **Grace period extension**: User missed renewal deadline
3. **Policy change**: Extend all credentials during migration
4. **Emergency extension**: System issues prevented normal renewal

## Related Files

- [credential.rs](../state/credential.doc.en.md) - Credential structure
- [issue_credential.rs](./issue_credential.doc.en.md) - Initial issuance
- [verify_credential.rs](./verify_credential.doc.en.md) - Validity checks
- [events.rs](../events.doc.en.md) - CredentialRefreshed event
