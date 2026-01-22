# @credential-id/react

React SDK for Credential ID - Decentralized Verifiable Credentials on Solana with W3C DID support.

## Installation

```bash
npm install @credential-id/react
# or
pnpm add @credential-id/react
# or
yarn add @credential-id/react
```

## Peer Dependencies

This package requires the following peer dependencies:

```bash
npm install react react-dom @solana/web3.js @solana/wallet-adapter-react
```

## Quick Start

```tsx
import {
  CredentialProvider,
  CredentialModal,
  CredentialGate,
  CredentialButton,
  CredentialBadge,
  CredentialType,
  useCredential,
} from '@credential-id/react'
import '@credential-id/react/styles.css'

function App() {
  return (
    <CredentialProvider
      config={{
        network: 'devnet',
        programId: 'FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt',
        requiredCredentialType: CredentialType.KycBasic,
        apiEndpoint: 'http://localhost:3006',
        theme: 'dark',
      }}
    >
      <YourApp />
      <CredentialModal />
    </CredentialProvider>
  )
}
```

## Components

### CredentialProvider

Wrap your app with `CredentialProvider` to enable credential functionality.

```tsx
<CredentialProvider
  config={{
    network: 'devnet' | 'mainnet-beta',
    programId: string,
    requiredCredentialType?: CredentialType,
    apiEndpoint?: string,
    theme?: 'light' | 'dark' | 'auto',
    branding?: {
      companyName?: string,
      primaryColor?: string,
      privacyPolicyUrl?: string,
      termsUrl?: string,
    },
    onSuccess?: (credential) => void,
    onError?: (error) => void,
  }}
>
  {children}
</CredentialProvider>
```

### CredentialModal

Full-screen modal for the KYC verification flow.

```tsx
<CredentialModal />
```

### CredentialGate

Protect content that requires verified credentials.

```tsx
<CredentialGate
  requiredType={CredentialType.KycBasic}
  fallback={<NotVerifiedMessage />}
>
  <ProtectedContent />
</CredentialGate>
```

### CredentialButton

Quick action button to open verification modal.

```tsx
<CredentialButton variant="primary" showStatus />
```

### CredentialBadge

Display credential status badge.

```tsx
<CredentialBadge showType showExpiry />
```

## Hooks

### useCredential

Access credential state and actions.

```tsx
const {
  state,
  fetchCredential,
  hasValidCredential,
  getCredentialDID,
  openModal,
  closeModal,
} = useCredential()
```

### useCredentialStatus

Quick status check hook.

```tsx
const { isVerified, loading, credential } = useCredentialStatus()
```

### useNetworkAdmin

Admin operations for network management.

```tsx
const {
  networkStatus,
  issuers,
  setNetworkActive,
  setIssuerActive,
  closeCredential,
} = useNetworkAdmin({ apiEndpoint: 'http://localhost:3006' })
```

## Types

```typescript
enum CredentialType {
  KycBasic = 'kyc_basic',
  KycFull = 'kyc_full',
  AccreditedInvestor = 'accredited_investor',
  QualifiedPurchaser = 'qualified_purchaser',
  BrazilianCpf = 'brazilian_cpf',
  BrazilianCnpj = 'brazilian_cnpj',
}

enum CredentialStatus {
  Active = 'active',
  Expired = 'expired',
  Revoked = 'revoked',
  Suspended = 'suspended',
  Pending = 'pending',
}
```

## Utilities

### DID Functions

```tsx
import { createDID, parseDID, isValidDID } from '@credential-id/react'

// Create a DID from a Solana public key
const did = createDID(publicKey, 'devnet')
// => did:sol:devnet:ABC123...

// Parse a DID
const { publicKey, network } = parseDID(did)

// Validate a DID
const valid = isValidDID(did)
```

## Theming

Import styles and customize with CSS variables:

```css
:root {
  --cid-primary: #6366f1;
  --cid-primary-hover: #4f46e5;
  --cid-success: #10b981;
  --cid-error: #ef4444;
}
```

## License

MIT
