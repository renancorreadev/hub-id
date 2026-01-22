# error/mod.rs - Error Definitions Documentation

## Overview

The `error/mod.rs` file defines all custom error codes for the credential program. In Solana/Anchor programs, errors are represented as enums with specific codes and human-readable messages.

## File Structure

```rust
use anchor_lang::prelude::*;

#[error_code]
pub enum CredentialError {
    #[msg("Error message")]
    ErrorVariant,
    // ...
}
```

## Rust Concepts Explained

### 1. The `#[error_code]` Attribute

```rust
#[error_code]
pub enum CredentialError {
    // ...
}
```

**What it does**:
- Converts the enum into Anchor-compatible error codes
- Assigns unique numeric codes (starting from 6000)
- Implements required traits (`Error`, `Display`, etc.)
- Enables use with `Result<T, Error>` return types

**Generated code (simplified)**:
```rust
impl From<CredentialError> for ProgramError {
    fn from(e: CredentialError) -> ProgramError {
        ProgramError::Custom(6000 + e as u32)
    }
}
```

### 2. The `#[msg("...")]` Attribute

```rust
#[msg("Network is not active")]
NetworkNotActive,
```

**What it does**:
- Defines the human-readable error message
- Shown in logs and error responses
- Helps developers debug issues

**Without `#[msg]`**: Anchor would use the variant name as the message.

### 3. Error Enum Variants

Each variant represents a specific error condition:

```rust
pub enum CredentialError {
    NetworkNotActive,      // Code: 6000
    IssuerNotAuthorized,   // Code: 6001
    IssuerNotActive,       // Code: 6002
    // ... and so on
}
```

**Error codes**:
- Start at 6000 (Anchor convention)
- Each variant gets the next sequential number
- Clients can match on these codes

## Error Categories

### Authorization Errors

| Error | Code | When Thrown |
|-------|------|-------------|
| `UnauthorizedAdmin` | 6010 | Non-admin tries admin action |
| `UnauthorizedIssuer` | 6011 | Non-issuer tries issuer action |
| `IssuerNotAuthorized` | 6001 | Issuer not registered |
| `IssuerCannotIssueType` | 6015 | Issuer lacks capability |

### State Validation Errors

| Error | Code | When Thrown |
|-------|------|-------------|
| `NetworkNotActive` | 6000 | Network is paused |
| `IssuerNotActive` | 6002 | Issuer is deactivated |
| `CredentialNotActive` | 6005 | Credential not in Active status |
| `CredentialExpired` | 6006 | Credential past expiry |
| `CredentialRevoked` | 6007 | Credential was revoked |

### Existence Errors

| Error | Code | When Thrown |
|-------|------|-------------|
| `CredentialAlreadyExists` | 6003 | Trying to create duplicate |
| `CredentialNotFound` | 6004 | Credential account doesn't exist |

### Input Validation Errors

| Error | Code | When Thrown |
|-------|------|-------------|
| `InvalidCredentialType` | 6008 | Unknown credential type value |
| `InvalidExpiry` | 6009 | Invalid timestamp value |
| `NameTooLong` | 6012 | Name exceeds 64 chars |
| `UriTooLong` | 6013 | URI exceeds 200 chars |
| `ReasonTooLong` | 6014 | Reason exceeds 200 chars |

### Idempotency Errors

| Error | Code | When Thrown |
|-------|------|-------------|
| `SameAdmin` | 6017 | Transferring admin to same address |
| `NetworkAlreadyInState` | 6018 | Setting same network status |
| `IssuerAlreadyInState` | 6019 | Setting same issuer status |
| `CredentialStillActive` | 6016 | Trying to close active credential |

## How Errors Are Used

### 1. With `require!` Macro

```rust
require!(network.is_active, CredentialError::NetworkNotActive);
```

**Expands to**:
```rust
if !network.is_active {
    return Err(CredentialError::NetworkNotActive.into());
}
```

### 2. With Account Constraints

```rust
#[account(
    constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin
)]
pub network: Account<'info, CredentialNetwork>,
```

The `@` syntax specifies which error to throw if constraint fails.

### 3. Manual Error Return

```rust
if some_condition {
    return Err(CredentialError::InvalidExpiry.into());
}
```

### 4. In Match Statements

```rust
let cred_type = match credential_type {
    0 => CredentialType::KycBasic,
    1 => CredentialType::KycFull,
    _ => return Err(CredentialError::InvalidCredentialType.into()),
};
```

## Solana Error Handling

### Error Code Structure

Solana/Anchor errors follow this pattern:

```
+-------------------+
| Error Code: u32   |  e.g., 6000
+-------------------+
| Error Name        |  e.g., "NetworkNotActive"
+-------------------+
| Error Message     |  e.g., "Network is not active"
+-------------------+
```

### Error Propagation

```rust
pub fn my_instruction(ctx: Context<MyCtx>) -> Result<()> {
    // Error automatically propagates up
    validate_something()?;

    // Or explicitly return error
    if bad_condition {
        return Err(CredentialError::SomeError.into());
    }

    Ok(())
}
```

### Client-Side Error Handling (TypeScript)

```typescript
try {
    await program.methods.someInstruction().rpc();
} catch (error) {
    if (error instanceof AnchorError) {
        console.log("Error code:", error.error.errorCode.number);
        console.log("Error name:", error.error.errorCode.code);
        console.log("Error message:", error.error.errorMessage);

        // Handle specific errors
        if (error.error.errorCode.code === "NetworkNotActive") {
            console.log("The network is currently paused");
        }
    }
}
```

### Matching Error Codes

```typescript
const ERROR_CODES = {
    NetworkNotActive: 6000,
    IssuerNotAuthorized: 6001,
    // ...
};

if (error.error.errorCode.number === ERROR_CODES.NetworkNotActive) {
    // Handle network paused
}
```

## Best Practices

### 1. Descriptive Error Messages

```rust
// Good - explains what's wrong
#[msg("Issuer cannot issue this credential type")]
IssuerCannotIssueType,

// Bad - too vague
#[msg("Invalid")]
Invalid,
```

### 2. Granular Error Types

```rust
// Good - specific errors
CredentialExpired,
CredentialRevoked,
CredentialNotActive,

// Bad - one catch-all
InvalidCredential,
```

### 3. Consistent Naming

```rust
// Good - consistent pattern
NetworkNotActive,
IssuerNotActive,
CredentialNotActive,

// Bad - inconsistent
NetworkPaused,
IssuerDisabled,
CredentialInvalid,
```

### 4. Use Constraints Where Possible

```rust
// Preferred - checked at deserialization
#[account(
    constraint = network.is_active @ CredentialError::NetworkNotActive
)]

// Also valid - checked in logic
require!(network.is_active, CredentialError::NetworkNotActive);
```

## Complete Error Reference

| Variant | Code | Message |
|---------|------|---------|
| `NetworkNotActive` | 6000 | Network is not active |
| `IssuerNotAuthorized` | 6001 | Issuer is not authorized |
| `IssuerNotActive` | 6002 | Issuer is not active |
| `CredentialAlreadyExists` | 6003 | Credential already exists for this holder |
| `CredentialNotFound` | 6004 | Credential not found |
| `CredentialNotActive` | 6005 | Credential is not active |
| `CredentialExpired` | 6006 | Credential has expired |
| `CredentialRevoked` | 6007 | Credential has been revoked |
| `InvalidCredentialType` | 6008 | Invalid credential type |
| `InvalidExpiry` | 6009 | Invalid expiry timestamp |
| `UnauthorizedAdmin` | 6010 | Unauthorized - only admin can perform this action |
| `UnauthorizedIssuer` | 6011 | Unauthorized - only issuer can perform this action |
| `NameTooLong` | 6012 | Name too long |
| `UriTooLong` | 6013 | URI too long |
| `ReasonTooLong` | 6014 | Reason too long |
| `IssuerCannotIssueType` | 6015 | Issuer cannot issue this credential type |
| `CredentialStillActive` | 6016 | Credential must be revoked or expired to close |
| `SameAdmin` | 6017 | New admin cannot be the same as current admin |
| `NetworkAlreadyInState` | 6018 | Network is already in this state |
| `IssuerAlreadyInState` | 6019 | Issuer is already in this state |

## Related Files

- [lib.rs](../lib.doc.en.md) - Uses errors in instruction handlers
- [instructions/](../instructions/) - Where errors are thrown
- [events.rs](../events.doc.en.md) - Events emitted alongside errors
