# state/mod.rs - State Module Entry Point Documentation

## Overview

The `mod.rs` file in the `state` directory is the **module entry point** that organizes and exports all state (account) definitions for the Solana Anchor program.

## File Contents

```rust
pub mod credential;    // User credential account definitions
pub mod issuer;        // Issuer account definitions
pub mod network;       // Network configuration account

pub use credential::*; // Re-export all from credential
pub use issuer::*;     // Re-export all from issuer
pub use network::*;    // Re-export all from network
```

## Rust Concepts Explained

### 1. Module Declaration (`mod`)

```rust
pub mod credential;
```

**What this does**:
- Declares a submodule named `credential`
- `pub` makes it accessible from outside this module
- Rust looks for either:
  - `credential.rs` in the same directory, OR
  - `credential/mod.rs` (for nested modules)

**Without `pub`**:
```rust
mod credential;  // Private - only accessible within state module
```

### 2. Re-exports (`pub use`)

```rust
pub use credential::*;
```

**What this does**:
- The `*` (glob import) brings ALL public items from `credential` into scope
- `pub use` re-exports them, making them accessible to importers

**Why use re-exports?**

Without re-exports, users must write:
```rust
use crate::state::credential::UserCredential;
use crate::state::issuer::CredentialIssuer;
use crate::state::network::CredentialNetwork;
```

With re-exports, users can write:
```rust
use crate::state::{UserCredential, CredentialIssuer, CredentialNetwork};
// Or even simpler:
use crate::state::*;
```

### 3. Module Hierarchy

```
state/
├── mod.rs          <- This file (entry point)
├── credential.rs   <- UserCredential, CredentialType, CredentialStatus
├── issuer.rs       <- CredentialIssuer
└── network.rs      <- CredentialNetwork
```

The `mod.rs` file acts as a "hub" that:
1. Declares which submodules exist
2. Controls visibility (public vs private)
3. Re-exports for convenient access

## Solana/Anchor Concepts

### State vs Instructions

In Anchor programs, code is typically organized into:

| Directory | Purpose |
|-----------|---------|
| `state/` | Account struct definitions (data schemas) |
| `instructions/` | Transaction handlers (logic) |
| `error/` | Custom error definitions |
| `events/` | Event definitions |

### Account Data Structures

State files define **account schemas** - the data structures stored on-chain:

```rust
#[account]           // Anchor macro for account data
#[derive(InitSpace)] // Auto-calculate space needed
pub struct MyAccount {
    pub field1: u64,
    pub field2: Pubkey,
}
```

### PDA Seeds in State

Each state struct typically defines its PDA seed:

```rust
impl CredentialNetwork {
    pub const SEED: &'static [u8] = b"credential_network";
}
```

This allows consistent PDA derivation across the program.

## Best Practices

### 1. Keep mod.rs Simple

The module file should only contain:
- Module declarations (`pub mod`)
- Re-exports (`pub use`)

Avoid putting struct definitions or logic here.

### 2. Use Descriptive Module Names

```rust
pub mod credential;  // Good - describes what's inside
pub mod types;       // Bad - too generic
```

### 3. Consider Selective Re-exports

For large modules, you might want selective re-exports:

```rust
// Instead of:
pub use credential::*;

// Be explicit:
pub use credential::{UserCredential, CredentialType, CredentialStatus};
```

This prevents namespace pollution and makes dependencies clearer.

## Common Patterns

### Importing in Other Files

From `lib.rs`:
```rust
pub mod state;
// Now crate::state::UserCredential is available
```

From an instruction file:
```rust
use crate::state::{CredentialNetwork, UserCredential};
```

### Conditional Compilation

Sometimes you might see:
```rust
#[cfg(feature = "admin")]
pub mod admin_state;
```

This conditionally includes a module based on compile features.

## Related Files

- [credential.rs](./credential.doc.en.md) - User credential definitions
- [issuer.rs](./issuer.doc.en.md) - Issuer definitions
- [network.rs](./network.doc.en.md) - Network configuration
