# events.rs - Event Definitions Documentation

## Overview

The `events.rs` file defines all events that the credential program emits. Events in Solana/Anchor are like logs that can be indexed and queried by off-chain services, enabling real-time tracking of on-chain activity.

## Why Events Matter

Events enable:
1. **Off-chain indexing** - Build searchable databases
2. **Real-time notifications** - Trigger webhooks/alerts
3. **Analytics** - Track usage metrics
4. **Audit trails** - Compliance and debugging
5. **UI updates** - Reflect changes immediately

## File Structure

```rust
use anchor_lang::prelude::*;

#[event]
pub struct EventName {
    pub field1: Type,
    pub field2: Type,
}
```

## Rust Concepts Explained

### 1. The `#[event]` Attribute

```rust
#[event]
pub struct NetworkInitialized {
    pub admin: Pubkey,
    pub name: String,
    pub timestamp: i64,
}
```

**What it does**:
- Marks the struct as an Anchor event
- Implements `AnchorSerialize` and `AnchorDeserialize`
- Generates a unique discriminator (8 bytes)
- Enables use with `emit!()` macro

**Generated discriminator**:
```rust
// First 8 bytes of sha256("event:NetworkInitialized")
const DISCRIMINATOR: [u8; 8] = [0x12, 0x34, ...];
```

### 2. Event Fields

```rust
pub struct CredentialIssued {
    pub holder: Pubkey,         // Who received the credential
    pub issuer: Pubkey,         // Who issued it
    pub credential_pda: Pubkey, // The credential account address
    pub credential_type: u8,    // Type as enum discriminant
    pub expires_at: i64,        // Expiration timestamp
    pub metadata_uri: String,   // Off-chain data link
    pub timestamp: i64,         // When it happened
}
```

**Field design principles**:
- Include all data needed to reconstruct state
- Use `Pubkey` for account references
- Use `u8` for enum values (saves space)
- Always include `timestamp` for ordering

### 3. Emitting Events

```rust
emit!(CredentialIssued {
    holder: ctx.accounts.holder.key(),
    issuer: ctx.accounts.issuer.authority,
    credential_pda: ctx.accounts.credential.key(),
    credential_type: credential_type,
    expires_at: expiry_timestamp,
    metadata_uri: metadata_uri.clone(),
    timestamp: clock.unix_timestamp,
});
```

**The `emit!` macro**:
- Serializes the event
- Writes to the transaction log
- Can be called multiple times per instruction

## Event Categories

### Network Events

#### NetworkInitialized
Emitted when the credential network is first created.

```rust
#[event]
pub struct NetworkInitialized {
    pub admin: Pubkey,              // Initial admin
    pub name: String,               // Network name
    pub credential_fee_lamports: u64, // Fee setting
    pub timestamp: i64,             // Creation time
}
```

**Use case**: Track network deployment, initial configuration.

#### NetworkStatusChanged
Emitted when network is paused/unpaused.

```rust
#[event]
pub struct NetworkStatusChanged {
    pub admin: Pubkey,          // Who changed it
    pub previous_status: bool,  // Was active/paused
    pub new_status: bool,       // Is now active/paused
    pub timestamp: i64,
}
```

**Use case**: Alert on network pause, compliance tracking.

#### AdminTransferred
Emitted when network admin changes.

```rust
#[event]
pub struct AdminTransferred {
    pub previous_admin: Pubkey,
    pub new_admin: Pubkey,
    pub timestamp: i64,
}
```

**Use case**: Security monitoring, access control auditing.

### Issuer Events

#### IssuerRegistered
Emitted when a new issuer joins the network.

```rust
#[event]
pub struct IssuerRegistered {
    pub authority: Pubkey,  // Issuer's wallet
    pub name: String,       // Organization name
    pub uri: String,        // Metadata URI
    pub timestamp: i64,
}
```

**Use case**: Directory building, onboarding tracking.

#### IssuerStatusChanged
Emitted when issuer is activated/deactivated.

```rust
#[event]
pub struct IssuerStatusChanged {
    pub authority: Pubkey,      // Issuer affected
    pub previous_status: bool,  // Was active?
    pub new_status: bool,       // Is now active?
    pub changed_by: Pubkey,     // Admin who changed
    pub timestamp: i64,
}
```

**Use case**: Compliance alerts, issuer monitoring.

### Credential Events

#### CredentialIssued
Emitted when a new credential is created.

```rust
#[event]
pub struct CredentialIssued {
    pub holder: Pubkey,
    pub issuer: Pubkey,
    pub credential_pda: Pubkey,
    pub credential_type: u8,
    pub expires_at: i64,
    pub metadata_uri: String,
    pub timestamp: i64,
}
```

**Use case**: User notifications, KYC tracking.

#### CredentialVerified
Emitted when credential is checked.

```rust
#[event]
pub struct CredentialVerified {
    pub holder: Pubkey,
    pub credential_pda: Pubkey,
    pub is_valid: bool,         // Verification result
    pub reason: String,         // Why invalid (if applicable)
    pub timestamp: i64,
}
```

**Use case**: Compliance reporting, verification stats.

#### CredentialRevoked
Emitted when credential is revoked.

```rust
#[event]
pub struct CredentialRevoked {
    pub holder: Pubkey,
    pub credential_pda: Pubkey,
    pub revoked_by: Pubkey,     // Issuer or admin
    pub reason: String,         // Revocation reason
    pub timestamp: i64,
}
```

**Use case**: Compliance alerts, holder notifications.

#### CredentialRefreshed
Emitted when credential expiry is extended.

```rust
#[event]
pub struct CredentialRefreshed {
    pub holder: Pubkey,
    pub credential_pda: Pubkey,
    pub refreshed_by: Pubkey,
    pub previous_expiry: i64,
    pub new_expiry: i64,
    pub timestamp: i64,
}
```

**Use case**: Renewal tracking, expiry monitoring.

#### CredentialStatusChanged
Emitted on any status change.

```rust
#[event]
pub struct CredentialStatusChanged {
    pub holder: Pubkey,
    pub credential_pda: Pubkey,
    pub previous_status: u8,    // 0=Active, 1=Expired, 2=Revoked, 3=Suspended
    pub new_status: u8,
    pub timestamp: i64,
}
```

**Use case**: State machine tracking, audit logs.

#### CredentialClosed
Emitted when credential account is closed.

```rust
#[event]
pub struct CredentialClosed {
    pub holder: Pubkey,
    pub credential_pda: Pubkey,
    pub rent_reclaimed: u64,    // SOL returned
    pub closed_by: Pubkey,
    pub timestamp: i64,
}
```

**Use case**: Cleanup tracking, rent accounting.

### Transfer Events

#### TransferVerification
Emitted during Transfer Hook execution.

```rust
#[event]
pub struct TransferVerification {
    pub from: Pubkey,
    pub to: Pubkey,
    pub mint: Pubkey,
    pub amount: u64,
    pub allowed: bool,
    pub reason: String,
    pub timestamp: i64,
}
```

**Use case**: Transfer monitoring, compliance enforcement.

## Consuming Events

### Using Anchor (TypeScript)

```typescript
// Subscribe to events
const listener = program.addEventListener("CredentialIssued", (event, slot) => {
    console.log("New credential issued!");
    console.log("Holder:", event.holder.toString());
    console.log("Type:", event.credentialType);
    console.log("Slot:", slot);
});

// Later, remove listener
program.removeEventListener(listener);
```

### Parsing from Transaction Logs

```typescript
import { BorshCoder, EventParser } from "@coral-xyz/anchor";

const coder = new BorshCoder(idl);
const eventParser = new EventParser(program.programId, coder);

// Parse events from transaction
const events = eventParser.parseLogs(transaction.meta.logMessages);
for (const event of events) {
    console.log("Event name:", event.name);
    console.log("Event data:", event.data);
}
```

### Building an Indexer

```typescript
// Pseudo-code for indexer
async function indexEvents(connection: Connection) {
    const signatures = await connection.getSignaturesForAddress(programId);

    for (const sig of signatures) {
        const tx = await connection.getTransaction(sig.signature);
        const events = parseEvents(tx.meta.logMessages);

        for (const event of events) {
            await database.insert({
                signature: sig.signature,
                eventName: event.name,
                data: event.data,
                slot: tx.slot,
                timestamp: tx.blockTime,
            });
        }
    }
}
```

## Best Practices

### 1. Include All Relevant Data

```rust
// Good - complete information
emit!(CredentialRevoked {
    holder: credential.holder,
    credential_pda: credential.key(),
    revoked_by: authority.key(),
    reason: reason.clone(),
    timestamp: clock.unix_timestamp,
});

// Bad - missing context
emit!(CredentialRevoked {
    credential_pda: credential.key(),
});
```

### 2. Use Consistent Timestamp Field

```rust
// Always include timestamp as last field
pub timestamp: i64,
```

### 3. Document Event Purposes

```rust
/// Event emitted when a credential is verified
/// Used by indexers to track verification activity
#[event]
pub struct CredentialVerified { ... }
```

### 4. Keep Events Small

Large events cost more compute units. Avoid including large strings unnecessarily.

## Related Files

- [lib.rs](./lib.doc.en.md) - Instructions that emit events
- [error/mod.rs](./error/mod.doc.en.md) - Errors related to events
- [instructions/](./instructions/) - Event emission locations
