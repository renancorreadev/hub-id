# network.rs - Network Configuration Account Documentation

## Overview

The `network.rs` file defines the **CredentialNetwork** account - the singleton configuration account that stores global settings for the entire credential protocol. There is only ONE network account per deployed program.

## File Structure

```rust
use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace)]
pub struct CredentialNetwork {
    // ... fields
}

impl CredentialNetwork {
    pub const SEED: &'static [u8] = b"credential_network";
}
```

## Rust Concepts Explained

### 1. The Account Struct

```rust
#[account]
#[derive(InitSpace)]
pub struct CredentialNetwork {
    /// Network admin authority
    pub admin: Pubkey,

    /// Network name (e.g., "Hub Credential Network")
    #[max_len(64)]
    pub name: String,

    /// Fee for issuing credentials (in lamports)
    pub credential_fee_lamports: u64,

    /// Total credentials issued
    pub total_credentials_issued: u64,

    /// Total active credentials
    pub active_credentials: u64,

    /// Total registered issuers
    pub total_issuers: u64,

    /// Network status
    pub is_active: bool,

    /// Created timestamp
    pub created_at: i64,

    /// Bump for PDA derivation
    pub bump: u8,
}
```

### 2. Field Types Breakdown

| Field | Type | Size | Purpose |
|-------|------|------|---------|
| `admin` | `Pubkey` | 32 bytes | Authority who can manage the network |
| `name` | `String` | 4+64 bytes | Human-readable network identifier |
| `credential_fee_lamports` | `u64` | 8 bytes | Fee charged per credential operation |
| `total_credentials_issued` | `u64` | 8 bytes | Counter for all credentials ever issued |
| `active_credentials` | `u64` | 8 bytes | Counter for currently valid credentials |
| `total_issuers` | `u64` | 8 bytes | Counter for registered issuers |
| `is_active` | `bool` | 1 byte | Emergency pause switch |
| `created_at` | `i64` | 8 bytes | Unix timestamp of creation |
| `bump` | `u8` | 1 byte | PDA bump seed |

### 3. Documentation Comments

```rust
/// Network admin authority
pub admin: Pubkey,
```

The `///` syntax creates **documentation comments** that:
- Appear in generated Rust docs (`cargo doc`)
- Show in IDE tooltips
- Are included in the IDL for client libraries

### 4. The `#[max_len(64)]` Attribute

```rust
#[max_len(64)]
pub name: String,
```

This tells Anchor's `InitSpace` derive:
- Maximum string length is 64 characters
- Allocate 4 bytes (length prefix) + 64 bytes = 68 bytes

**Why strings need length prefix**:
```
Memory layout:
[4 bytes: length][variable bytes: content]
     ↓
[0x0A 0x00 0x00 0x00]["Hub Network"]
         10 bytes        content
```

### 5. Timestamps and Solana Clock

```rust
pub created_at: i64,
```

- Uses `i64` for Unix timestamps (seconds since 1970)
- Obtained via `Clock::get()?.unix_timestamp` in instructions
- Signed (`i64`) because Solana's clock returns signed values

### 6. The Bump Field

```rust
pub bump: u8,
```

**What is a bump?**
- PDAs are derived from seeds, but not all seed combinations produce valid addresses
- Anchor finds a "bump" value (0-255) that makes the address valid
- Storing the bump avoids recalculating it on every instruction

**How bumps work**:
```rust
// Derivation:
seeds = [b"credential_network"]
bump = 254  // Found by trying 255, 254, ... until valid

// Full PDA calculation:
PDA = hash(seeds + [bump] + program_id)
```

### 7. Constant Seed Definition

```rust
impl CredentialNetwork {
    pub const SEED: &'static [u8] = b"credential_network";
}
```

**Why define as constant?**
- Single source of truth for the seed
- Used in both account creation and validation
- Prevents typos across the codebase

**Lifetime `'static`**:
- `&'static [u8]` means the reference lives for the entire program
- String literals are automatically `'static`

## Solana Concepts

### Singleton Pattern

The network account is a **singleton** - only one instance exists:

```rust
#[account(
    init,
    payer = admin,
    space = 8 + CredentialNetwork::INIT_SPACE,
    seeds = [CredentialNetwork::SEED],  // Just the seed, no dynamic part
    bump,
)]
pub network: Account<'info, CredentialNetwork>,
```

Because the seed is fixed (`b"credential_network"`), only one PDA can be derived.

### Account Space Calculation

```
8 bytes   - Anchor discriminator (identifies account type)
32 bytes  - admin
68 bytes  - name (4 + 64)
8 bytes   - credential_fee_lamports
8 bytes   - total_credentials_issued
8 bytes   - active_credentials
8 bytes   - total_issuers
1 byte    - is_active
8 bytes   - created_at
1 byte    - bump
─────────────────────────
150 bytes total
```

### Admin Authority Pattern

The `admin` field enables:
1. **Authorization checks** in instructions
2. **Admin key rotation** via `transfer_admin`
3. **Emergency pause** via `set_network_active`

```rust
// Example authorization check:
constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin
```

### Network Pause (Circuit Breaker)

The `is_active` field implements an emergency stop:

```rust
// Check in instructions:
constraint = network.is_active @ CredentialError::NetworkNotActive
```

**When to pause**:
- Security incident detected
- Bug discovered requiring fix
- Protocol upgrade in progress

## Code Examples

### Reading Network State (Instruction)

```rust
pub fn some_instruction(ctx: Context<SomeContext>) -> Result<()> {
    let network = &ctx.accounts.network;

    // Check if network is active
    require!(network.is_active, CredentialError::NetworkNotActive);

    // Read statistics
    msg!("Total issuers: {}", network.total_issuers);
    msg!("Active credentials: {}", network.active_credentials);

    Ok(())
}
```

### Updating Network Statistics

```rust
pub fn issue_credential(ctx: Context<IssueCredential>) -> Result<()> {
    let network = &mut ctx.accounts.network;

    // Increment counters
    network.total_credentials_issued += 1;
    network.active_credentials += 1;

    Ok(())
}
```

### Client-Side: Fetching Network Account (TypeScript)

```typescript
// Derive the PDA
const [networkPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential_network")],
    program.programId
);

// Fetch the account
const network = await program.account.credentialNetwork.fetch(networkPda);

console.log("Network Name:", network.name);
console.log("Admin:", network.admin.toString());
console.log("Is Active:", network.isActive);
console.log("Total Issuers:", network.totalIssuers.toString());
```

## Design Decisions

### Why Store Statistics On-Chain?

| Approach | Pros | Cons |
|----------|------|------|
| On-chain stats | Always accurate, atomic updates | Uses storage space |
| Off-chain indexer | No storage cost | Can be out of sync |

This program stores basic stats on-chain for:
- Quick access without indexer
- Atomic consistency
- Simple client queries

### Why Single Admin?

For simplicity, this uses a single admin model. For production, consider:
- **Multisig**: Require multiple signatures
- **Timelock**: Delay admin actions
- **DAO governance**: Token-weighted voting

## Related Files

- [credential.rs](./credential.doc.en.md) - User credentials managed by network
- [issuer.rs](./issuer.doc.en.md) - Issuers registered with network
- [initialize_network.rs](../instructions/initialize_network.doc.en.md) - Creates this account
- [transfer_admin.rs](../instructions/transfer_admin.doc.en.md) - Changes admin
- [set_network_active.rs](../instructions/set_network_active.doc.en.md) - Pauses/unpauses
