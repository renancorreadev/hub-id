# set_network_active.rs - Network Status Documentation

## Overview

The `set_network_active` instruction allows the network admin to pause or unpause the entire credential network. This is a critical safety mechanism (circuit breaker) for emergencies.

## Accounts Structure

```rust
#[derive(Accounts)]
pub struct SetNetworkActive<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        mut,
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
        constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin,
    )]
    pub network: Account<'info, CredentialNetwork>,
}
```

## Handler Function

```rust
pub fn set_network_active(ctx: Context<SetNetworkActive>, is_active: bool) -> Result<()> {
    let network = &mut ctx.accounts.network;

    require!(
        network.is_active != is_active,
        CredentialError::NetworkAlreadyInState
    );

    let previous_status = network.is_active;
    network.is_active = is_active;

    let clock = Clock::get()?;

    emit!(NetworkStatusChanged {
        admin: ctx.accounts.admin.key(),
        previous_status,
        new_status: is_active,
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Network status changed: {} -> {}",
        previous_status,
        is_active
    );

    Ok(())
}
```

### Key Operations

#### Idempotency Check
```rust
require!(
    network.is_active != is_active,
    CredentialError::NetworkAlreadyInState
);
```

Prevents redundant transactions and ensures clear state changes.

#### Status Toggle
```rust
network.is_active = is_active;
```

Simple boolean assignment.

## Client Usage (TypeScript)

```typescript
// Derive network PDA
const [networkPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential_network")],
    program.programId
);

// Pause network
await program.methods
    .setNetworkActive(false)
    .accounts({
        admin: adminWallet.publicKey,
        network: networkPda,
    })
    .rpc();

// Unpause network
await program.methods
    .setNetworkActive(true)
    .accounts({
        admin: adminWallet.publicKey,
        network: networkPda,
    })
    .rpc();
```

## Effect on Other Instructions

When network is paused (`is_active = false`):

| Instruction | Blocked? | Reason |
|-------------|----------|--------|
| `initialize_network` | ✅ Yes | Network already exists |
| `register_issuer` | ✅ Yes | Constraint check |
| `issue_credential` | ✅ Yes | Constraint check |
| `verify_credential` | ❌ No | No network check |
| `revoke_credential` | ❌ No | No network active check |
| `refresh_credential` | ❌ No | No network reference |
| `transfer_admin` | ❌ No | Admin must work |
| `set_network_active` | ❌ No | Admin must unpause |
| `set_issuer_active` | ❌ No | Admin must work |
| `close_credential` | ❌ No | Cleanup must work |

**Design principle**: Admin operations and cleanup always work.

## Pause Flow

```
Normal Operation
┌─────────────────┐
│  is_active=true │
│                 │
│ ✅ register_issuer
│ ✅ issue_credential
│ ✅ All operations
└────────┬────────┘
         │
         │ Admin pauses
         ▼
Paused State
┌─────────────────┐
│ is_active=false │
│                 │
│ ❌ register_issuer
│ ❌ issue_credential
│ ✅ verify, revoke
│ ✅ admin operations
└────────┬────────┘
         │
         │ Admin unpauses
         ▼
Normal Operation
```

## When to Pause

| Scenario | Action | Duration |
|----------|--------|----------|
| Security breach | Pause immediately | Until resolved |
| Smart contract bug | Pause + investigate | Until fix deployed |
| Network upgrade | Pause during migration | Minutes to hours |
| Regulatory request | Pause | As required |
| DDoS attack | Pause | Until mitigated |

## Emergency Response Checklist

```
1. ⚠️  Detect issue (monitoring, alerts, user reports)
2. 🛑 Pause network immediately
3. 📣 Notify stakeholders
4. 🔍 Investigate root cause
5. 🔧 Develop fix
6. 🧪 Test fix on devnet
7. 🚀 Deploy fix
8. ✅ Unpause network
9. 📊 Post-mortem analysis
```

## Security Considerations

1. **Admin-only**: Only admin can toggle
2. **No delay**: Immediate effect (consider timelock for unpausing)
3. **Event emission**: Full audit trail
4. **Idempotency**: Prevents accidental double-toggle

## Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `UnauthorizedAdmin` | Not admin | Use admin wallet |
| `NetworkAlreadyInState` | Already paused/unpaused | Check current state first |

## Monitoring Integration

```typescript
// Subscribe to status changes
program.addEventListener("NetworkStatusChanged", (event) => {
    if (!event.newStatus) {
        // Network paused!
        sendAlert("URGENT: Network paused by " + event.admin);
        updateStatusPage("paused");
    } else {
        sendAlert("Network resumed by " + event.admin);
        updateStatusPage("active");
    }
});
```

## Related Files

- [network.rs](../state/network.doc.en.md) - Network account with is_active field
- [register_issuer.rs](./register_issuer.doc.en.md) - Blocked when paused
- [issue_credential.rs](./issue_credential.doc.en.md) - Blocked when paused
- [events.rs](../events.doc.en.md) - NetworkStatusChanged event
