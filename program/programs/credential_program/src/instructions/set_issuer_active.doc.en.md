# set_issuer_active.rs - Issuer Status Documentation

## Overview

The `set_issuer_active` instruction allows the network admin to activate or deactivate individual issuers. This provides granular control over who can issue credentials.

## Accounts Structure

```rust
#[derive(Accounts)]
#[instruction(issuer_authority: Pubkey)]
pub struct SetIssuerActive<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
        constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin,
    )]
    pub network: Account<'info, CredentialNetwork>,

    #[account(
        mut,
        seeds = [CredentialIssuer::SEED, issuer_authority.as_ref()],
        bump = issuer.bump,
    )]
    pub issuer: Account<'info, CredentialIssuer>,
}
```

## Rust Concepts Explained

### 1. The `#[instruction(...)]` Attribute

```rust
#[derive(Accounts)]
#[instruction(issuer_authority: Pubkey)]
pub struct SetIssuerActive<'info> { ... }
```

**What it does**:
- Declares instruction arguments used in account constraints
- `issuer_authority` comes from the instruction call
- Allows using the argument in seed derivation

**Without `#[instruction]`**: You couldn't use `issuer_authority` in seeds.

### 2. Using Instruction Argument in Seeds

```rust
#[account(
    mut,
    seeds = [CredentialIssuer::SEED, issuer_authority.as_ref()],
    bump = issuer.bump,
)]
pub issuer: Account<'info, CredentialIssuer>,
```

The `issuer_authority` parameter is used to derive which issuer account to modify.

## Handler Function

```rust
pub fn set_issuer_active(
    ctx: Context<SetIssuerActive>,
    _issuer_authority: Pubkey,  // Used in account constraints, not here
    is_active: bool,
) -> Result<()> {
    let issuer = &mut ctx.accounts.issuer;

    require!(
        issuer.is_active != is_active,
        CredentialError::IssuerAlreadyInState
    );

    let previous_status = issuer.is_active;
    issuer.is_active = is_active;

    let clock = Clock::get()?;

    emit!(IssuerStatusChanged {
        authority: issuer.authority,
        previous_status,
        new_status: is_active,
        changed_by: ctx.accounts.admin.key(),
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Issuer {} status changed: {} -> {}",
        issuer.authority,
        previous_status,
        is_active
    );

    Ok(())
}
```

### Key Operations

#### Underscore Prefix
```rust
_issuer_authority: Pubkey,  // Used in constraints, not in body
```

The `_` prefix tells Rust this variable is intentionally unused in the function body.

#### Idempotency Check
```rust
require!(
    issuer.is_active != is_active,
    CredentialError::IssuerAlreadyInState
);
```

#### Event with Changed By
```rust
emit!(IssuerStatusChanged {
    authority: issuer.authority,
    changed_by: ctx.accounts.admin.key(),  // Who made the change
    ...
});
```

Records which admin made the change for audit purposes.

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

// Deactivate issuer
await program.methods
    .setIssuerActive(issuerAuthority, false)
    .accounts({
        admin: adminWallet.publicKey,
        network: networkPda,
        issuer: issuerPda,
    })
    .rpc();

// Reactivate issuer
await program.methods
    .setIssuerActive(issuerAuthority, true)
    .accounts({
        admin: adminWallet.publicKey,
        network: networkPda,
        issuer: issuerPda,
    })
    .rpc();
```

## Effect on Deactivated Issuer

| Operation | Allowed? |
|-----------|----------|
| Issue new credentials | ❌ No |
| Refresh existing credentials | ❌ No |
| Revoke own credentials | ✅ Yes (via admin) |
| View issuer data | ✅ Yes |

## Deactivation Flow

```
Active Issuer
┌─────────────────┐
│ is_active=true  │
│                 │
│ ✅ issue_credential
│ ✅ refresh_credential
└────────┬────────┘
         │
         │ Admin deactivates
         ▼
Inactive Issuer
┌─────────────────┐
│ is_active=false │
│                 │
│ ❌ issue_credential
│ ❌ refresh_credential
│ ✅ credentials still valid
└────────┬────────┘
         │
         │ Admin reactivates
         ▼
Active Issuer
```

## When to Deactivate

| Scenario | Action |
|----------|--------|
| KYC license expired | Deactivate until renewed |
| Policy violation | Deactivate + investigate |
| Issuer request | Deactivate temporarily |
| Business closure | Deactivate permanently |
| Suspicious activity | Deactivate immediately |

## Existing Credentials

**Important**: Deactivating an issuer does NOT affect existing credentials:
- Already issued credentials remain valid
- They will expire normally
- They can still be revoked
- They can still be verified

## Security Considerations

1. **Admin-only**: Only network admin can change
2. **Specific issuer**: Changes one issuer, not all
3. **No cascade**: Existing credentials unaffected
4. **Reversible**: Can reactivate later
5. **Audit trail**: Event records who changed

## Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `UnauthorizedAdmin` | Not admin | Use admin wallet |
| `IssuerAlreadyInState` | Already active/inactive | Check current state |
| `AccountNotFound` | Issuer doesn't exist | Check authority pubkey |

## Bulk Operations

For deactivating multiple issuers:

```typescript
// Get all issuers
const issuers = await program.account.credentialIssuer.all();

// Build instructions
const instructions = issuers
    .filter(i => i.account.isActive && shouldDeactivate(i))
    .map(issuer => {
        const [issuerPda] = PublicKey.findProgramAddressSync(
            [Buffer.from("issuer"), issuer.account.authority.toBuffer()],
            program.programId
        );
        return program.methods
            .setIssuerActive(issuer.account.authority, false)
            .accounts({
                admin: adminWallet.publicKey,
                network: networkPda,
                issuer: issuerPda,
            })
            .instruction();
    });

// Execute in batches
for (const batch of chunk(instructions, 10)) {
    const tx = new Transaction().add(...await Promise.all(batch));
    await sendAndConfirmTransaction(connection, tx, [adminWallet]);
}
```

## Related Files

- [issuer.rs](../state/issuer.doc.en.md) - Issuer account with is_active field
- [register_issuer.rs](./register_issuer.doc.en.md) - Creates issuers
- [issue_credential.rs](./issue_credential.doc.en.md) - Checks issuer active
- [events.rs](../events.doc.en.md) - IssuerStatusChanged event
