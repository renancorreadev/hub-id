# Credential ID API Documentation

REST API for the Credential ID decentralized identity verification system on Solana.

## Base URL

```
http://localhost:3001/api
```

## Authentication

Most endpoints require a valid Solana wallet signature for authentication. Use the `/auth/nonce` and `/auth/verify` endpoints to obtain a JWT token.

## Endpoints

### Authentication

#### Get Nonce
```http
GET /auth/nonce/:walletAddress
```

Returns a nonce for wallet signature verification.

**Response:**
```json
{
  "nonce": "Sign this message to authenticate: abc123...",
  "expiresAt": 1704067200000
}
```

#### Verify Signature
```http
POST /auth/verify
```

**Body:**
```json
{
  "walletAddress": "7XxW...",
  "signature": "base58-encoded-signature",
  "nonce": "Sign this message to authenticate: abc123..."
}
```

**Response:**
```json
{
  "token": "jwt-token",
  "expiresAt": 1704153600000
}
```

---

### KYC Sessions

#### Create Session
```http
POST /kyc/session
```

**Body:**
```json
{
  "walletAddress": "7XxW...",
  "credentialType": "kycBasic"
}
```

**Credential Types:**
- `kycBasic` - Basic identity verification
- `kycFull` - Full KYC with document verification
- `accreditedInvestor` - SEC accredited investor status
- `qualifiedPurchaser` - Qualified purchaser status
- `brazilianCpf` - Brazilian CPF verification
- `brazilianCnpj` - Brazilian CNPJ verification

**Response:**
```json
{
  "sessionId": "uuid",
  "status": "pending",
  "walletAddress": "7XxW...",
  "credentialType": "kycBasic",
  "createdAt": 1704067200000,
  "expiresAt": 1704069000000
}
```

#### Get Session Status
```http
GET /kyc/session/:sessionId
```

**Response:**
```json
{
  "sessionId": "uuid",
  "status": "completed",
  "walletAddress": "7XxW...",
  "credentialType": "kycBasic",
  "createdAt": 1704067200000,
  "expiresAt": 1704069000000,
  "verificationResult": {
    "passed": true,
    "credentialSignature": "tx-signature",
    "credentialPDA": "PDA-address",
    "holderDid": "did:sol:devnet:7XxW...",
    "metadataUri": "ipfs://Qm..."
  }
}
```

#### Update Session Data
```http
PUT /kyc/session/:sessionId
```

**Body (kycBasic):**
```json
{
  "fullName": "John Doe",
  "dateOfBirth": "1990-01-15",
  "country": "US"
}
```

**Body (brazilianCpf):**
```json
{
  "fullName": "João Silva",
  "cpf": "12345678901"
}
```

#### Submit for Verification
```http
POST /kyc/session/:sessionId/submit
```

Processes the KYC data and issues a credential on-chain if verification passes.

**Query Parameters:**
- `includeVC=true` - Include full Verifiable Credential in response

**Response:**
```json
{
  "sessionId": "uuid",
  "status": "completed",
  "walletAddress": "7XxW...",
  "credentialType": "kycBasic",
  "verificationResult": {
    "passed": true,
    "credentialSignature": "tx-signature",
    "credentialPDA": "PDA-address",
    "holderDid": "did:sol:devnet:7XxW...",
    "metadataUri": "ipfs://Qm..."
  }
}
```

---

### DID (Decentralized Identifiers)

#### Get DID for Wallet
```http
GET /did/:walletAddress
```

**Response:**
```json
{
  "did": "did:sol:devnet:7XxW...",
  "network": "devnet",
  "walletAddress": "7XxW..."
}
```

#### Get DID Document
```http
GET /did/:walletAddress/document
```

**Response:**
```json
{
  "@context": [
    "https://www.w3.org/ns/did/v1",
    "https://w3id.org/security/suites/ed25519-2020/v1"
  ],
  "id": "did:sol:devnet:7XxW...",
  "verificationMethod": [
    {
      "id": "did:sol:devnet:7XxW...#key-1",
      "type": "Ed25519VerificationKey2020",
      "controller": "did:sol:devnet:7XxW...",
      "publicKeyBase58": "7XxW..."
    }
  ],
  "authentication": ["did:sol:devnet:7XxW...#key-1"],
  "assertionMethod": ["did:sol:devnet:7XxW...#key-1"]
}
```

#### Resolve DID
```http
POST /did/resolve
```

**Body:**
```json
{
  "did": "did:sol:devnet:7XxW..."
}
```

**Response:**
```json
{
  "didDocument": { ... },
  "didResolutionMetadata": {
    "contentType": "application/did+ld+json",
    "retrieved": "2024-01-01T00:00:00.000Z"
  },
  "didDocumentMetadata": {
    "created": "2024-01-01T00:00:00.000Z",
    "network": "devnet"
  },
  "credential": { ... }
}
```

#### Get Credential with DID
```http
GET /did/:walletAddress/credential
```

**Response:**
```json
{
  "holderDid": "did:sol:devnet:7XxW...",
  "onChainCredential": {
    "publicKey": "PDA-address",
    "user": "7XxW...",
    "issuer": "issuer-pubkey",
    "credentialType": "kycBasic",
    "status": "active",
    "issuedAt": 1704067200,
    "expiresAt": 1735689600,
    "metadata": "ipfs://Qm..."
  },
  "didDocument": { ... }
}
```

#### Verify Verifiable Credential
```http
POST /did/verify-vc
```

**Body:**
```json
{
  "metadataUri": "ipfs://Qm..."
}
```

**Response:**
```json
{
  "valid": true,
  "metadata": {
    "@context": [...],
    "verifiableCredential": { ... },
    "holderDIDDocument": { ... },
    "issuerDIDDocument": { ... },
    "onChainCredential": {
      "programId": "FaJ4...",
      "credentialPDA": "PDA-address",
      "signature": "tx-signature"
    }
  }
}
```

#### Get Issuer Info
```http
GET /did/issuer/info
```

**Response:**
```json
{
  "did": "did:sol:devnet:issuer...",
  "didDocument": { ... },
  "programId": "FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt",
  "network": "devnet"
}
```

---

### Credentials (Direct Operations)

#### Issue Credential
```http
POST /credentials/issue
```

Requires admin authentication.

**Body:**
```json
{
  "userWallet": "7XxW...",
  "credentialType": "kycBasic",
  "expiresInDays": 365,
  "metadata": "optional-metadata-uri"
}
```

#### Verify Credential
```http
POST /credentials/verify
```

**Body:**
```json
{
  "userWallet": "7XxW...",
  "requiredType": "kycBasic"
}
```

**Response:**
```json
{
  "success": true,
  "isValid": true,
  "credential": { ... }
}
```

#### Get Credential
```http
GET /credentials/:walletAddress
```

#### Refresh Credential
```http
POST /credentials/refresh
```

**Body:**
```json
{
  "userWallet": "7XxW...",
  "newExpiresInDays": 365
}
```

#### Revoke Credential
```http
POST /credentials/revoke
```

**Body:**
```json
{
  "userWallet": "7XxW...",
  "reason": "Fraudulent activity detected"
}
```

---

## W3C Verifiable Credential Structure

When a credential is issued, a W3C compliant Verifiable Credential is created:

```json
{
  "@context": [
    "https://www.w3.org/2018/credentials/v1",
    "https://www.w3.org/2018/credentials/examples/v1",
    "https://credential-id.io/contexts/kyc/v1"
  ],
  "id": "did:sol:devnet:ISSUER:credential:PDA",
  "type": ["VerifiableCredential", "KYCCredential", "IdentityCredential"],
  "issuer": {
    "id": "did:sol:devnet:ISSUER_PUBKEY",
    "name": "Credential ID"
  },
  "issuanceDate": "2024-01-01T00:00:00.000Z",
  "expirationDate": "2025-01-01T00:00:00.000Z",
  "credentialSubject": {
    "id": "did:sol:devnet:HOLDER_PUBKEY",
    "kycLevel": "kycBasic",
    "verifiedAt": "2024-01-01T00:00:00.000Z",
    "fullNameVerified": true,
    "dateOfBirthVerified": true,
    "countryVerified": true,
    "country": "US"
  },
  "proof": {
    "type": "Ed25519Signature2020",
    "created": "2024-01-01T00:00:00.000Z",
    "verificationMethod": "did:sol:devnet:ISSUER_PUBKEY#key-1",
    "proofPurpose": "assertionMethod",
    "proofValue": "base58-signature"
  }
}
```

---

## Environment Variables

```env
# Server
PORT=3001
NODE_ENV=development

# Solana
SOLANA_NETWORK=devnet
SOLANA_RPC_URL=https://api.devnet.solana.com
CREDENTIAL_PROGRAM_ID=FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt

# Issuer (required for credential issuance)
ISSUER_PRIVATE_KEY=base58-encoded-private-key

# Security
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=24h

# CORS
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

# IPFS (optional, for VC metadata storage)
PINATA_JWT=your-pinata-jwt
# or
PINATA_API_KEY=your-api-key
PINATA_SECRET_KEY=your-secret-key
```

---

## Error Responses

All endpoints return errors in this format:

```json
{
  "error": "Error message",
  "details": [...]  // Optional, for validation errors
}
```

Common HTTP status codes:
- `400` - Bad Request (validation error)
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error
