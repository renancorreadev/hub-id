# lib.rs - Program Entry Point Documentation

## Overview

The `lib.rs` file is the **main entry point** of a Solana Anchor program. It defines:
- The program ID (on-chain address)
- All public instructions that can be called
- Module declarations for organizing code

## File Structure

```rust
use anchor_lang::prelude::*;      // Import Anchor framework

pub mod error;                     // Error definitions module
pub mod events;                    // Event definitions module
pub mod instructions;              // Instruction handlers module
pub mod state;                     // Account state definitions module

use instructions::*;               // Import all instruction types

declare_id!("FaJ4X...");          // Program ID declaration

#[program]                         // Program module macro
pub mod credential_program {
    // ... instructions
}
```

## Rust Concepts Explained

### 1. Module System (`mod` and `use`)

```rust
pub mod error;        // Declares a public module named "error"
pub mod events;       // Rust looks for error.rs or error/mod.rs

use instructions::*;  // Imports everything from instructions module
```

**What is a module?**
- Modules organize code into logical units
- `pub mod` makes the module accessible to other files
- `use` brings items into scope so you don't need full paths

### 2. The Prelude Pattern

```rust
use anchor_lang::prelude::*;
```

A **prelude** is a collection of commonly used items. The `*` (glob import) brings in:
- `Pubkey` - Public key type
- `Account` - Account wrapper
- `Context` - Transaction context
- `Result` - Error handling type
- Common macros and traits

### 3. `declare_id!` Macro

```rust
declare_id!("FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt");
```

**Purpose**: Associates a unique identifier with your program.

**How it works**:
- Creates a constant `ID` of type `Pubkey`
- The Solana runtime uses this to verify the program being called
- Must match the keypair in `target/deploy/credential_program-keypair.json`

**Generate a new ID**:
```bash
solana-keygen grind --starts-with HUB:1
```

### 4. The `#[program]` Attribute Macro

```rust
#[program]
pub mod credential_program {
    use super::*;

    pub fn initialize_network(...) -> Result<()> {
        // instruction logic
    }
}
```

**What it does**:
- Marks this module as the program's instruction dispatcher
- Generates boilerplate code for:
  - Deserializing instruction data
  - Validating accounts
  - Routing to correct handler

**`use super::*`** imports everything from the parent module (the crate root).

### 5. Instruction Function Signature

```rust
pub fn initialize_network(
    ctx: Context<InitializeNetwork>,    // Account context
    network_name: String,                // Instruction argument
    credential_fee_lamports: u64,        // Instruction argument
) -> Result<()> {                        // Return type
    instructions::initialize_network(ctx, network_name, credential_fee_lamports)
}
```

**Breakdown**:

| Part | Explanation |
|------|-------------|
| `pub fn` | Public function (callable externally) |
| `ctx: Context<T>` | Accounts required for this instruction |
| `String`, `u64` | Arguments passed in transaction |
| `Result<()>` | Returns Ok(()) on success or Error |

### 6. Context Generic Type

```rust
Context<InitializeNetwork>
```

The `Context` struct provides:
- `ctx.accounts` - Validated account references
- `ctx.program_id` - The program's public key
- `ctx.remaining_accounts` - Additional unchecked accounts
- `ctx.bumps` - PDA bump seeds

## Solana Concepts

### Program Derived Addresses (PDAs)

PDAs are deterministic addresses derived from:
```
seeds + program_id -> PDA address
```

Used for:
- Creating accounts owned by the program
- Storing state without needing a private key

### Instruction Flow

```
Client                    Solana Runtime              Your Program
  |                            |                           |
  |-- Transaction ------------>|                           |
  |   (instruction data)       |                           |
  |                            |-- Deserialize ----------->|
  |                            |   Validate accounts       |
  |                            |                           |-- Execute
  |                            |<-- Result ----------------|
  |<-- Confirmation -----------|                           |
```

### Account Model

Solana programs are **stateless**. All state is stored in **accounts**:

```
Account {
    pubkey: The account's address
    lamports: SOL balance (1 SOL = 1B lamports)
    data: Byte array (your serialized state)
    owner: Program that can modify this account
    executable: Is this a program?
}
```

## Complete Code with Comments

```rust
// Import the Anchor framework's commonly used items
use anchor_lang::prelude::*;

// Declare submodules - Rust will look for these files:
// - error/mod.rs or error.rs
// - events.rs
// - instructions/mod.rs or instructions.rs
// - state/mod.rs or state.rs
pub mod error;
pub mod events;
pub mod instructions;
pub mod state;

// Bring all public items from instructions into scope
// This allows using InitializeNetwork instead of instructions::InitializeNetwork
use instructions::*;

// This macro creates a constant ID with your program's address
// The Solana runtime verifies this matches the deployed program
declare_id!("FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt");

// The #[program] attribute marks this as the instruction entry point
// Anchor generates code to:
// 1. Parse incoming instruction data
// 2. Deserialize and validate accounts
// 3. Route to the correct function
#[program]
pub mod credential_program {
    // Import everything from parent scope (the crate root)
    use super::*;

    /// Initialize the credential network configuration
    ///
    /// This function creates the singleton network account that stores
    /// global configuration and statistics.
    ///
    /// # Arguments
    /// * `ctx` - The context containing validated accounts
    /// * `network_name` - Human readable name (max 64 chars)
    /// * `credential_fee_lamports` - Fee for operations
    ///
    /// # Returns
    /// * `Result<()>` - Ok if successful, Error otherwise
    pub fn initialize_network(
        ctx: Context<InitializeNetwork>,
        network_name: String,
        credential_fee_lamports: u64,
    ) -> Result<()> {
        // Delegate to the actual implementation in instructions module
        instructions::initialize_network(ctx, network_name, credential_fee_lamports)
    }

    // ... other instructions follow the same pattern
}
```

## Common Patterns

### 1. Delegating to Instruction Modules

```rust
pub fn my_instruction(ctx: Context<MyInstruction>) -> Result<()> {
    instructions::my_instruction(ctx)
}
```

This pattern:
- Keeps lib.rs clean and readable
- Puts complex logic in dedicated files
- Makes testing easier

### 2. Doc Comments

```rust
/// This is a doc comment
/// It appears in generated documentation
pub fn my_function() {}
```

Triple slashes (`///`) create documentation that:
- Shows in IDE tooltips
- Generates HTML docs with `cargo doc`
- Appears in the IDL for client libraries

## Testing

Run tests with:
```bash
anchor test                      # Full test with local validator
anchor test --skip-local-validator  # Against existing validator
```

## Building

```bash
anchor build                     # Compile program
anchor deploy                    # Deploy to configured cluster
```

## Related Files

- [error/mod.rs](./error/mod.doc.en.md) - Error definitions
- [events.rs](./events.doc.en.md) - Event definitions
- [state/](./state/) - Account structures
- [instructions/](./instructions/) - Instruction handlers
