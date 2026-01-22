# Credential ID

Decentralized Verifiable Credentials on Solana with W3C DID support.

## Overview

Credential ID is a complete solution for decentralized identity verification on Solana. It provides:

- **On-chain credential storage** using Solana smart contracts
- **W3C DID compliance** with the `did:sol` method
- **W3C Verifiable Credentials** stored on IPFS
- **React SDK** for easy integration into any application
- **REST API** for credential management

## Architecture

```
credential-id/
├── program/           # Solana Anchor program (Rust)
├── portal-app/        # React SDK (@credential-id/react)
├── api/               # KYC API service
└── examples/          # Demo applications
```

## Quick Start

### 1. Install the React SDK

```bash
npm install @credential-id/react
```

### 2. Wrap your app with providers

```tsx
import {
  CredentialProvider,
  CredentialModal,
  CredentialType,
} from '@credential-id/react'
import '@credential-id/react/styles.css'

function App() {
  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets}>
        <WalletModalProvider>
          <CredentialProvider
            config={{
              network: 'devnet',
              programId: 'FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt',
              requiredCredentialType: CredentialType.KycBasic,
              apiEndpoint: 'https://api.credential-id.io',
            }}
          >
            <YourApp />
            <CredentialModal />
          </CredentialProvider>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  )
}
```

### 3. Protect content with CredentialGate

```tsx
import { CredentialGate, CredentialType } from '@credential-id/react'

function ProtectedPage() {
  return (
    <CredentialGate requiredType={CredentialType.KycBasic}>
      <SecretContent />
    </CredentialGate>
  )
}
```

## Packages

### @credential-id/react

React SDK with components and hooks for credential verification.

**Components:**
- `CredentialProvider` - Context provider
- `CredentialModal` - Verification modal
- `CredentialGate` - Protected content wrapper
- `CredentialButton` - Quick action button
- `CredentialBadge` - Status badge

**Hooks:**
- `useCredential()` - Main credential hook
- `useCredentialStatus()` - Detailed status info

[Full documentation](./portal-app/README.md)

### Solana Program

Anchor program for on-chain credential storage.

**Instructions:**
- `initialize_network` - Setup credential network
- `register_issuer` - Register credential issuer
- `issue_credential` - Issue credential to wallet
- `verify_credential` - Verify credential validity
- `refresh_credential` - Extend credential expiry
- `revoke_credential` - Revoke credential

**Events:**
- `CredentialIssued`
- `CredentialVerified`
- `CredentialRevoked`
- `CredentialRefreshed`

### KYC API

REST API for KYC session management and credential issuance.

**Endpoints:**
- `POST /api/kyc/session` - Create KYC session
- `PUT /api/kyc/session/:id` - Update session data
- `POST /api/kyc/session/:id/submit` - Submit for verification
- `GET /api/did/:wallet` - Get DID for wallet
- `POST /api/did/verify-vc` - Verify Verifiable Credential

[API documentation](./api/kyc-api/API.md)

## W3C Standards

### DID Method: did:sol

Format: `did:sol:network:publicKey`

Examples:
- Devnet: `did:sol:devnet:7XxWTXMiZzEaG54aXQtfsoA78F6CDScpYAjuMHBUbKQ7`
- Mainnet: `did:sol:7XxWTXMiZzEaG54aXQtfsoA78F6CDScpYAjuMHBUbKQ7`

### Verifiable Credentials

Credentials follow the W3C VC Data Model:

```json
{
  "@context": ["https://www.w3.org/2018/credentials/v1"],
  "type": ["VerifiableCredential", "KYCCredential"],
  "issuer": {
    "id": "did:sol:devnet:ISSUER",
    "name": "Credential ID"
  },
  "credentialSubject": {
    "id": "did:sol:devnet:HOLDER",
    "kycLevel": "kycBasic"
  },
  "proof": {
    "type": "Ed25519Signature2020",
    "proofValue": "..."
  }
}
```

## Credential Types

| Type | Description |
|------|-------------|
| `KycBasic` | Basic identity (name, DOB, country) |
| `KycFull` | Full KYC with document verification |
| `AccreditedInvestor` | SEC accredited investor status |
| `QualifiedPurchaser` | Qualified purchaser status |
| `BrazilianCpf` | Brazilian CPF verification |
| `BrazilianCnpj` | Brazilian CNPJ verification |

## Development

### Prerequisites

- Node.js 18+
- Rust & Anchor CLI
- Solana CLI

### Setup

```bash
# Clone repository
git clone https://github.com/your-org/credential-id
cd credential-id

# Install dependencies
cd portal-app && npm install
cd ../api/kyc-api && npm install

# Build Solana program
cd program && anchor build

# Start API
cd api/kyc-api && npm run dev

# Start demo app
cd examples/demo-app && npm install && npm run dev
```

### Environment Variables

```env
# API
SOLANA_NETWORK=devnet
SOLANA_RPC_URL=https://api.devnet.solana.com
CREDENTIAL_PROGRAM_ID=FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt
ISSUER_PRIVATE_KEY=your-issuer-keypair
JWT_SECRET=your-jwt-secret

# IPFS (optional)
PINATA_JWT=your-pinata-jwt
```

## Security

- Credentials are stored on-chain and cannot be tampered with
- Private data is hashed before storage
- Verifiable Credentials are signed with Ed25519
- API uses JWT authentication with wallet signatures

## License

MIT

## Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.
