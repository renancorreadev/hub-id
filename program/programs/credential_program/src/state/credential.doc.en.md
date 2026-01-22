# credential.rs - User Credential Account Documentation

## Overview

The `credential.rs` file defines the **UserCredential** account structure - the core data that represents a user's KYC/verification status on-chain. This is what the Transfer Hook checks to verify if a wallet can transfer tokens.

## File Structure

```rust
use anchor_lang::prelude::*;

pub enum CredentialType { ... }    // Types of credentials
pub enum CredentialStatus { ... }  // Credential states

#[account]
pub struct UserCredential { ... }  // The main account structure

impl UserCredential { ... }        // Methods on the account
```

## Rust Concepts Explained

### 1. Enums (Enumerations)

```rust
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
pub enum CredentialType {
    KycBasic = 0,
    KycFull = 1,
    AccreditedInvestor = 2,
    QualifiedPurchaser = 3,
    BrazilianCpf = 4,
    BrazilianCnpj = 5,
}
```

**What is an enum?**
- An enum (enumeration) represents a type that can be one of several variants
- Each variant can optionally have associated data
- In this case, we use discriminant values (`= 0`, `= 1`, etc.) for serialization

**Explicit Discriminants**:
```rust
KycBasic = 0,  // Stored as byte 0x00 on-chain
KycFull = 1,   // Stored as byte 0x01 on-chain
```

This ensures:
- Stable serialization (won't change if we reorder variants)
- Client compatibility (TypeScript can use the same numbers)
- Space efficiency (stored as single byte)

### 2. Derive Macros

```rust
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
```

Each derive macro adds functionality:

| Derive | Purpose |
|--------|---------|
| `AnchorSerialize` | Convert to bytes for on-chain storage |
| `AnchorDeserialize` | Convert from bytes when reading |
| `Clone` | Create copies with `.clone()` |
| `Copy` | Allow implicit copying (no move semantics) |
| `PartialEq` | Enable `==` comparison |
| `Eq` | Full equality (all values comparable) |
| `InitSpace` | Calculate storage space automatically |
| `Debug` | Enable `{:?}` formatting |

### 3. Account Struct

```rust
#[account]
#[derive(InitSpace)]
pub struct UserCredential {
    pub holder: Pubkey,           // 32 bytes
    pub issuer: Pubkey,           // 32 bytes
    pub credential_type: CredentialType,  // 1 byte
    pub status: CredentialStatus,         // 1 byte
    pub issued_at: i64,           // 8 bytes
    pub expires_at: i64,          // 8 bytes
    pub last_verified_at: i64,    // 8 bytes
    #[max_len(200)]
    pub metadata_uri: String,     // 4 + 200 bytes
    #[max_len(200)]
    pub revocation_reason: String, // 4 + 200 bytes
    pub version: u8,              // 1 byte
    pub bump: u8,                 // 1 byte
}
```

**The `#[account]` Macro**:
- Marks this struct as a Solana account data type
- Adds an 8-byte discriminator at the beginning
- Enables use in Anchor's `Account<'info, UserCredential>` wrapper

**The `#[max_len(200)]` Attribute**:
- Tells `InitSpace` the maximum string length
- Strings use 4 bytes for length prefix + content bytes
- `#[max_len(200)]` = 4 + 200 = 204 bytes

### 4. Field Types Explained

| Type | Size | Description |
|------|------|-------------|
| `Pubkey` | 32 bytes | Solana public key |
| `i64` | 8 bytes | Signed 64-bit integer (for timestamps) |
| `u64` | 8 bytes | Unsigned 64-bit integer |
| `u8` | 1 byte | Unsigned 8-bit integer |
| `bool` | 1 byte | Boolean (true/false) |
| `String` | 4 + len | Dynamic string (length-prefixed) |

### 5. Implementation Block

```rust
impl UserCredential {
    pub const SEED: &'static [u8] = b"credential";

    pub fn is_valid(&self, current_timestamp: i64) -> bool {
        if self.status != CredentialStatus::Active {
            return false;
        }
        if self.expires_at > 0 && current_timestamp > self.expires_at {
            return false;
        }
        true
    }
}
```

**Constants in `impl`**:
```rust
pub const SEED: &'static [u8] = b"credential";
```

- `const` - compile-time constant
- `&'static [u8]` - reference to a byte slice that lives forever
- `b"credential"` - byte string literal

**Methods**:
```rust
pub fn is_valid(&self, current_timestamp: i64) -> bool
```

- `&self` - borrows the struct immutably
- Returns `bool` - true if credential is valid

## Solana Concepts

### Program Derived Addresses (PDAs)

The credential account uses a PDA derived from:
```rust
seeds = [UserCredential::SEED, holder.key().as_ref()]
// = ["credential", <holder_pubkey_bytes>]
```

This means:
- Each wallet can have ONE credential account
- The address is deterministic (can be computed off-chain)
- Only the program can sign for this account

### Account Space Calculation

Anchor calculates space with `InitSpace`:

```
8 bytes  - Anchor discriminator
32 bytes - holder (Pubkey)
32 bytes - issuer (Pubkey)
1 byte   - credential_type
1 byte   - status
8 bytes  - issued_at
8 bytes  - expires_at
8 bytes  - last_verified_at
204 bytes - metadata_uri (4 + 200)
204 bytes - revocation_reason (4 + 200)
1 byte   - version
1 byte   - bump
─────────────────────────
508 bytes total
```

### Transfer Hook Integration

The `is_valid()` method is used by the Transfer Hook:

```rust
// In transfer hook:
let credential = UserCredential::try_from_slice(&account_data)?;
if !credential.is_valid(Clock::get()?.unix_timestamp) {
    return Err(ErrorCode::InvalidCredential);
}
```

## Credential Lifecycle

```
┌─────────────┐     ┌────────────┐     ┌─────────────┐
│   ISSUED    │────>│   ACTIVE   │────>│   EXPIRED   │
│             │     │            │     │             │
└─────────────┘     └─────┬──────┘     └─────────────┘
                          │
                          │ revoke_credential
                          ▼
                    ┌────────────┐
                    │  REVOKED   │
                    │            │
                    └────────────┘
```

## Code Examples

### Creating a Credential (in instruction)

```rust
let credential = &mut ctx.accounts.credential;
credential.holder = ctx.accounts.holder.key();
credential.issuer = ctx.accounts.issuer.authority;
credential.credential_type = CredentialType::from(credential_type);
credential.status = CredentialStatus::Active;
credential.issued_at = clock.unix_timestamp;
credential.expires_at = expiry_timestamp;
credential.last_verified_at = clock.unix_timestamp;
credential.metadata_uri = metadata_uri;
credential.revocation_reason = String::new();
credential.version = 1;
credential.bump = ctx.bumps.credential;
```

### Checking Validity (client-side in TypeScript)

```typescript
const credential = await program.account.userCredential.fetch(credentialPda);

const now = Math.floor(Date.now() / 1000);
const isValid =
    credential.status.active !== undefined &&
    (credential.expiresAt.toNumber() === 0 ||
     credential.expiresAt.toNumber() > now);
```

## Related Files

- [issuer.rs](./issuer.doc.en.md) - Issuer who creates credentials
- [network.rs](./network.doc.en.md) - Network configuration
- [issue_credential.rs](../instructions/issue_credential.doc.en.md) - Credential issuance logic
- [verify_credential.rs](../instructions/verify_credential.doc.en.md) - Verification logic
