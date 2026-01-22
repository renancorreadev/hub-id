# transfer_admin.rs - Admin Transfer Documentation

## Overview

The `transfer_admin` instruction allows the current network admin to transfer control to a new wallet. This is critical for security (key rotation) and operational continuity.

## Accounts Structure

```rust
#[derive(Accounts)]
pub struct TransferAdmin<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    /// CHECK: This is the new admin wallet
    pub new_admin: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
        constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin,
    )]
    pub network: Account<'info, CredentialNetwork>,
}
```

## Rust Concepts Explained

### 1. Simple Admin Check

```rust
constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin
```

Only the current admin can transfer admin rights.

### 2. UncheckedAccount for New Admin

```rust
/// CHECK: This is the new admin wallet
pub new_admin: UncheckedAccount<'info>,
```

The new admin doesn't need to sign or have any specific account structure - it's just a pubkey to record.

## Handler Function

```rust
pub fn transfer_admin(ctx: Context<TransferAdmin>) -> Result<()> {
    let network = &mut ctx.accounts.network;
    let previous_admin = network.admin;
    let new_admin = ctx.accounts.new_admin.key();

    require!(
        previous_admin != new_admin,
        CredentialError::SameAdmin
    );

    network.admin = new_admin;

    let clock = Clock::get()?;

    emit!(AdminTransferred {
        previous_admin,
        new_admin,
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Admin transferred: {} -> {}",
        previous_admin,
        new_admin
    );

    Ok(())
}
```

### Key Operations

#### Idempotency Check
```rust
require!(
    previous_admin != new_admin,
    CredentialError::SameAdmin
);
```

Prevents transferring to the same address (no-op that would waste transaction fees).

#### Simple Assignment
```rust
network.admin = new_admin;
```

The admin field is just a `Pubkey` - no complex logic needed.

## Client Usage (TypeScript)

```typescript
// Derive network PDA
const [networkPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential_network")],
    program.programId
);

// Transfer admin to new wallet
await program.methods
    .transferAdmin()
    .accounts({
        admin: currentAdminWallet.publicKey,
        newAdmin: newAdminPubkey,
        network: networkPda,
    })
    .signers([currentAdminWallet])
    .rpc();
```

## Transfer Flow

```
┌──────────────────┐
│  Current Admin   │
│    (signer)      │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Check: admin    │
│  == network.admin│
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Check: old !=    │
│        new       │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Update:         │
│  network.admin   │
│  = new_admin     │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Emit Event      │
└──────────────────┘
```

## Security Considerations

### 1. No Acceptance Required
The new admin doesn't need to accept - they immediately gain control. This is a design choice:
- **Pros**: Simpler, faster transfer
- **Cons**: Can transfer to wrong address

### 2. Irreversible
Once transferred, only the new admin can transfer again. If transferred to wrong address:
- Contact new admin owner, OR
- Funds may be permanently inaccessible

### 3. Key Rotation Best Practices
```
1. Generate new keypair offline
2. Verify new address multiple times
3. Test with small operation first
4. Store new keypair securely
5. Execute transfer
6. Verify new admin can operate
```

## When to Transfer Admin

| Scenario | Recommended Action |
|----------|-------------------|
| Compromised key | Transfer immediately |
| Team member leaving | Transfer to new team member |
| Upgrade to multisig | Transfer to multisig program |
| Regular rotation | Transfer periodically (monthly/quarterly) |

## Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `UnauthorizedAdmin` | Signer is not current admin | Use admin wallet |
| `SameAdmin` | New admin same as current | Use different address |

## Future Improvements

For production, consider implementing:

1. **Two-step transfer**:
   ```rust
   // Step 1: Current admin proposes
   pub fn propose_admin(new_admin: Pubkey)

   // Step 2: New admin accepts
   pub fn accept_admin()
   ```

2. **Timelock**:
   ```rust
   // Delay between proposal and execution
   pub fn propose_admin(new_admin: Pubkey, execute_after: i64)
   pub fn execute_admin_transfer()
   ```

3. **Multisig**:
   ```rust
   // Require multiple signatures
   pub fn transfer_admin(signatures: Vec<Signature>)
   ```

## Related Files

- [network.rs](../state/network.doc.en.md) - Network account with admin field
- [set_network_active.rs](./set_network_active.doc.en.md) - Admin-only operation
- [events.rs](../events.doc.en.md) - AdminTransferred event
