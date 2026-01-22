# initialize_network.rs - Network Initialization Documentation

## Overview

The `initialize_network` instruction creates the singleton CredentialNetwork account. This is called once when deploying the protocol and sets up the global configuration.

## Accounts Structure

```rust
#[derive(Accounts)]
pub struct InitializeNetwork<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        init,
        payer = admin,
        space = 8 + CredentialNetwork::INIT_SPACE,
        seeds = [CredentialNetwork::SEED],
        bump,
    )]
    pub network: Account<'info, CredentialNetwork>,

    pub system_program: Program<'info, System>,
}
```

## Rust Concepts Explained

### 1. The `#[derive(Accounts)]` Macro

```rust
#[derive(Accounts)]
pub struct InitializeNetwork<'info> { ... }
```

**What it does**:
- Generates account deserialization code
- Implements `Accounts` trait
- Enables automatic validation

### 2. Lifetime Parameter `'info`

```rust
pub struct InitializeNetwork<'info> { ... }
```

**Purpose**: The `'info` lifetime tells Rust that all account references live for the same duration as the transaction's account info.

### 3. Account Attributes

#### `#[account(mut)]`
```rust
#[account(mut)]
pub admin: Signer<'info>,
```
- `mut` = account can be modified (lamports will decrease due to rent payment)
- `Signer` = must sign the transaction

#### `#[account(init, ...)]`
```rust
#[account(
    init,
    payer = admin,
    space = 8 + CredentialNetwork::INIT_SPACE,
    seeds = [CredentialNetwork::SEED],
    bump,
)]
pub network: Account<'info, CredentialNetwork>,
```

| Attribute | Purpose |
|-----------|---------|
| `init` | Create new account |
| `payer = admin` | Who pays rent |
| `space = ...` | Bytes to allocate |
| `seeds = [...]` | PDA derivation seeds |
| `bump` | Auto-find valid bump |

### 4. Space Calculation

```rust
space = 8 + CredentialNetwork::INIT_SPACE
```

**Why 8 +?** Anchor adds 8-byte discriminator to identify account type.

`INIT_SPACE` is auto-calculated by `#[derive(InitSpace)]` on the struct.

### 5. System Program

```rust
pub system_program: Program<'info, System>,
```

Required for:
- Creating accounts
- Transferring lamports
- Any system-level operations

## Handler Function

```rust
pub fn initialize_network(
    ctx: Context<InitializeNetwork>,
    network_name: String,
    credential_fee_lamports: u64,
) -> Result<()> {
    require!(network_name.len() <= 64, CredentialError::NameTooLong);

    let network = &mut ctx.accounts.network;
    let clock = Clock::get()?;

    network.admin = ctx.accounts.admin.key();
    network.name = network_name;
    network.credential_fee_lamports = credential_fee_lamports;
    network.total_credentials_issued = 0;
    network.active_credentials = 0;
    network.total_issuers = 0;
    network.is_active = true;
    network.created_at = clock.unix_timestamp;
    network.bump = ctx.bumps.network;

    emit!(NetworkInitialized {
        admin: ctx.accounts.admin.key(),
        name: network.name.clone(),
        credential_fee_lamports,
        timestamp: clock.unix_timestamp,
    });

    msg!("Credential Network initialized: {}", network.name);

    Ok(())
}
```

### Key Operations Explained

#### Input Validation
```rust
require!(network_name.len() <= 64, CredentialError::NameTooLong);
```
Uses `require!` macro - if false, returns the error.

#### Getting Mutable Reference
```rust
let network = &mut ctx.accounts.network;
```
`&mut` allows modifying the account data.

#### Clock Sysvar
```rust
let clock = Clock::get()?;
```
- Gets current on-chain time
- `?` propagates errors

#### Setting Account Fields
```rust
network.admin = ctx.accounts.admin.key();
network.bump = ctx.bumps.network;
```
- `.key()` gets the Pubkey
- `ctx.bumps.network` is the auto-found bump

#### Event Emission
```rust
emit!(NetworkInitialized { ... });
```
Logs an event for off-chain indexers.

#### Debug Logging
```rust
msg!("Credential Network initialized: {}", network.name);
```
Writes to transaction logs (useful for debugging).

## Client Usage (TypeScript)

```typescript
import { Program } from "@coral-xyz/anchor";
import { PublicKey, SystemProgram } from "@solana/web3.js";

// Derive the network PDA
const [networkPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential_network")],
    program.programId
);

// Call the instruction
await program.methods
    .initializeNetwork(
        "Hub Credential Network",  // network_name
        new BN(1000000)            // credential_fee_lamports (0.001 SOL)
    )
    .accounts({
        admin: wallet.publicKey,
        network: networkPda,
        systemProgram: SystemProgram.programId,
    })
    .rpc();
```

## Security Considerations

1. **One-time initialization**: PDA seeds ensure only one network can exist
2. **Admin is the initializer**: First caller becomes admin
3. **Cannot be re-initialized**: `init` constraint prevents overwriting

## Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `AccountAlreadyInUse` | Network already initialized | Use existing network |
| `NameTooLong` | Name > 64 chars | Use shorter name |
| `InsufficientFunds` | Payer lacks SOL | Fund the wallet |

## Related Files

- [network.rs](../state/network.doc.en.md) - Account structure
- [events.rs](../events.doc.en.md) - NetworkInitialized event
- [lib.rs](../lib.doc.en.md) - Instruction entry point
