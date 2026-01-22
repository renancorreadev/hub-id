# instructions/mod.rs - Instructions Module Entry Point Documentation

## Overview

The `mod.rs` file in the `instructions` directory organizes all instruction handlers. Each instruction is a public function that can be called via a transaction.

## File Structure

```rust
pub mod initialize_network;
pub mod register_issuer;
pub mod issue_credential;
pub mod verify_credential;
pub mod revoke_credential;
pub mod refresh_credential;
pub mod transfer_admin;
pub mod set_network_active;
pub mod set_issuer_active;
pub mod close_credential;

pub use initialize_network::*;
pub use register_issuer::*;
// ... etc
```

## Instruction Overview

| Instruction | Purpose | Who Can Call |
|-------------|---------|--------------|
| `initialize_network` | Create network singleton | Anyone (once) |
| `register_issuer` | Add new KYC provider | Admin only |
| `issue_credential` | Create credential for user | Issuer only |
| `verify_credential` | Check credential validity | Anyone |
| `revoke_credential` | Revoke a credential | Issuer or Admin |
| `refresh_credential` | Extend credential expiry | Original Issuer |
| `transfer_admin` | Change network admin | Current Admin |
| `set_network_active` | Pause/unpause network | Admin only |
| `set_issuer_active` | Enable/disable issuer | Admin only |
| `close_credential` | Close credential account | Holder or Admin |

## Instruction Flow Diagram

```
                    ┌─────────────────────┐
                    │ initialize_network  │ (once)
                    └──────────┬──────────┘
                               │
                    ┌──────────▼──────────┐
                    │   register_issuer   │ (admin)
                    └──────────┬──────────┘
                               │
┌──────────────────────────────┼──────────────────────────────┐
│                              │                              │
│ ┌──────────────────┐   ┌─────▼─────┐   ┌──────────────────┐ │
│ │ transfer_admin   │   │  issuer   │   │ set_network_active│ │
│ │ (key rotation)   │   │ (active)  │   │ (pause/unpause)   │ │
│ └──────────────────┘   └─────┬─────┘   └──────────────────┘ │
│                              │                              │
│                    ┌─────────▼─────────┐                    │
│                    │ issue_credential  │                    │
│                    └─────────┬─────────┘                    │
│                              │                              │
│         ┌────────────────────┼────────────────────┐         │
│         │                    │                    │         │
│   ┌─────▼─────┐       ┌──────▼──────┐      ┌─────▼─────┐   │
│   │  verify   │       │  refresh    │      │  revoke   │   │
│   │credential │       │ credential  │      │credential │   │
│   └───────────┘       └─────────────┘      └─────┬─────┘   │
│                                                   │         │
│                                          ┌───────▼───────┐  │
│                                          │close_credential│ │
│                                          └───────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Common Patterns

### 1. Account Struct + Handler Function

Each instruction file contains:

```rust
// Account struct - defines required accounts
#[derive(Accounts)]
pub struct MyInstruction<'info> {
    #[account(mut)]
    pub signer: Signer<'info>,
    // ... other accounts
}

// Handler function - contains logic
pub fn my_instruction(ctx: Context<MyInstruction>, args: Args) -> Result<()> {
    // instruction logic
    Ok(())
}
```

### 2. Context Access Pattern

```rust
pub fn handler(ctx: Context<MyContext>) -> Result<()> {
    // Access accounts
    let account = &mut ctx.accounts.my_account;

    // Access bumps (for PDAs created in this instruction)
    let bump = ctx.bumps.my_pda;

    // Access program ID
    let program_id = ctx.program_id;

    Ok(())
}
```

### 3. Error Handling Pattern

```rust
// Using require! macro
require!(condition, CredentialError::SomeError);

// Using match
let value = match input {
    0 => SomeEnum::Variant1,
    _ => return Err(CredentialError::InvalidInput.into()),
};
```

## Related Files

- [initialize_network.rs](./initialize_network.doc.en.md)
- [register_issuer.rs](./register_issuer.doc.en.md)
- [issue_credential.rs](./issue_credential.doc.en.md)
- [verify_credential.rs](./verify_credential.doc.en.md)
- [revoke_credential.rs](./revoke_credential.doc.en.md)
- [refresh_credential.rs](./refresh_credential.doc.en.md)
- [transfer_admin.rs](./transfer_admin.doc.en.md)
- [set_network_active.rs](./set_network_active.doc.en.md)
- [set_issuer_active.rs](./set_issuer_active.doc.en.md)
- [close_credential.rs](./close_credential.doc.en.md)
