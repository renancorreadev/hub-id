# issuer.rs - Documentação da Conta de Issuer de Credencial

## Visão Geral

O arquivo `issuer.rs` define a conta **CredentialIssuer** - representando uma entidade autorizada (organização) que pode emitir credenciais para usuários. Pense em issuers como provedores de KYC como Civic, Jumio, ou seu próprio serviço de verificação.

## Estrutura do Arquivo

```rust
use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace)]
pub struct CredentialIssuer {
    // ... campos
}

impl CredentialIssuer {
    pub const SEED: &'static [u8] = b"issuer";
}
```

## A Struct CredentialIssuer

```rust
#[account]
#[derive(InitSpace)]
pub struct CredentialIssuer {
    /// Autoridade do issuer (carteira que controla este issuer)
    pub authority: Pubkey,

    /// Nome do issuer (ex: "Hub KYC Provider")
    #[max_len(64)]
    pub name: String,

    /// URI do website/info do issuer
    #[max_len(200)]
    pub uri: String,

    /// Total de credenciais emitidas por este issuer
    pub credentials_issued: u64,

    /// Total de credenciais ativas
    pub active_credentials: u64,

    /// Total de credenciais revogadas
    pub revoked_credentials: u64,

    /// Este issuer está ativo/autorizado
    pub is_active: bool,

    /// Pode emitir credenciais KYC
    pub can_issue_kyc: bool,

    /// Pode emitir credenciais de Investidor Acreditado
    pub can_issue_accredited: bool,

    /// Timestamp de registro
    pub registered_at: i64,

    /// Bump para derivação de PDA
    pub bump: u8,
}
```

## Conceitos de Rust Explicados

### 1. Authority vs Issuer

```rust
pub authority: Pubkey,
```

**Distinção importante**:
- **Conta Issuer (PDA)**: A conta de armazenamento de dados on-chain
- **Authority (Pubkey)**: A carteira que controla o issuer

O PDA é derivado da authority:
```rust
seeds = [b"issuer", authority.key().as_ref()]
```

Isso significa que cada carteira pode se registrar como UM issuer.

### 2. Flags de Capacidade

```rust
pub can_issue_kyc: bool,
pub can_issue_accredited: bool,
```

Estas flags booleanas controlam quais tipos de credenciais um issuer pode criar:

| Flag | Tipos de Credencial Permitidos |
|------|-------------------------------|
| `can_issue_kyc` | KycBasic, KycFull, BrazilianCpf, BrazilianCnpj |
| `can_issue_accredited` | AccreditedInvestor, QualifiedPurchaser |

**Por que capacidades separadas?**
- Requisitos regulatórios diferem por tipo de credencial
- Alguns issuers podem ser certificados apenas para KYC básico
- Verificação de investidor acreditado requer licenças especiais

### 3. Campos de Estatísticas

```rust
pub credentials_issued: u64,   // Total já emitidas
pub active_credentials: u64,   // Atualmente válidas
pub revoked_credentials: u64,  // Explicitamente revogadas
```

**Relacionamento entre contadores**:
```
ativas = emitidas - revogadas - expiradas
```

Estas stats permitem:
- Rastreamento de reputação do issuer
- Dashboards analíticos
- Rate limiting (se necessário)

### 4. A Flag `is_active`

```rust
pub is_active: bool,
```

**Propósito**: Admin pode desativar issuers

**Casos de uso**:
- Issuer violou políticas
- Licença de KYC do issuer expirou
- Issuer solicitou desativação

**Verificação em instruções**:
```rust
constraint = issuer.is_active @ CredentialError::IssuerNotActive
```

### 5. Cálculo de Espaço da Conta

```
8 bytes   - Discriminador Anchor
32 bytes  - authority
68 bytes  - name (4 + 64)
204 bytes - uri (4 + 200)
8 bytes   - credentials_issued
8 bytes   - active_credentials
8 bytes   - revoked_credentials
1 byte    - is_active
1 byte    - can_issue_kyc
1 byte    - can_issue_accredited
8 bytes   - registered_at
1 byte    - bump
─────────────────────────
348 bytes total
```

## Conceitos Solana

### Derivação de PDA para Issuers

```rust
impl CredentialIssuer {
    pub const SEED: &'static [u8] = b"issuer";
}

// Uso em constraint de conta:
#[account(
    init,
    payer = admin,
    space = 8 + CredentialIssuer::INIT_SPACE,
    seeds = [CredentialIssuer::SEED, issuer_authority.key().as_ref()],
    bump,
)]
pub issuer: Account<'info, CredentialIssuer>,
```

**Insight chave**: O PDA do issuer é derivado da pubkey da authority, criando um mapeamento 1:1.

### Quem Pode Criar Issuers?

Apenas o **admin** da rede pode registrar issuers:

```rust
// Em accounts de RegisterIssuer:
#[account(
    constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin,
)]
pub network: Account<'info, CredentialNetwork>,
```

Este é um padrão gatekeeper - previne partes não autorizadas de se tornarem issuers.

### Permissões Issuer vs Admin da Rede

| Ação | Admin da Rede | Authority do Issuer |
|------|---------------|---------------------|
| Registrar novo issuer | ✅ | ❌ |
| Emitir credenciais | ❌ | ✅ |
| Revogar próprias credenciais | ❌ | ✅ |
| Desativar issuer | ✅ | ❌ |
| Revogar qualquer credencial | ✅ | ❌ |

## Exemplos de Código

### Registrando um Issuer (Instrução)

```rust
pub fn register_issuer(
    ctx: Context<RegisterIssuer>,
    issuer_name: String,
    issuer_uri: String,
) -> Result<()> {
    let issuer = &mut ctx.accounts.issuer;

    issuer.authority = ctx.accounts.issuer_authority.key();
    issuer.name = issuer_name;
    issuer.uri = issuer_uri;
    issuer.credentials_issued = 0;
    issuer.active_credentials = 0;
    issuer.revoked_credentials = 0;
    issuer.is_active = true;
    issuer.can_issue_kyc = true;
    issuer.can_issue_accredited = true;
    issuer.registered_at = Clock::get()?.unix_timestamp;
    issuer.bump = ctx.bumps.issuer;

    Ok(())
}
```

### Verificando Capacidade do Issuer (em issue_credential)

```rust
// Validar issuer pode emitir este tipo de credencial
match cred_type {
    CredentialType::KycBasic |
    CredentialType::KycFull |
    CredentialType::BrazilianCpf |
    CredentialType::BrazilianCnpj => {
        require!(
            ctx.accounts.issuer.can_issue_kyc,
            CredentialError::IssuerCannotIssueType
        );
    },
    CredentialType::AccreditedInvestor |
    CredentialType::QualifiedPurchaser => {
        require!(
            ctx.accounts.issuer.can_issue_accredited,
            CredentialError::IssuerCannotIssueType
        );
    },
}
```

### Cliente: Buscando Issuer (TypeScript)

```typescript
// Derivar o PDA do issuer da authority
const [issuerPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("issuer"), issuerAuthority.toBuffer()],
    program.programId
);

// Buscar a conta
const issuer = await program.account.credentialIssuer.fetch(issuerPda);

console.log("Nome do Issuer:", issuer.name);
console.log("Authority:", issuer.authority.toString());
console.log("Está Ativo:", issuer.isActive);
console.log("Pode Emitir KYC:", issuer.canIssueKyc);
console.log("Credenciais Emitidas:", issuer.credentialsIssued.toString());
```

### Listando Todos os Issuers (TypeScript)

```typescript
// Buscar todas as contas de issuer
const issuers = await program.account.credentialIssuer.all();

// Filtrar issuers ativos
const activeIssuers = issuers.filter(i => i.account.isActive);

console.log(`Encontrados ${activeIssuers.length} issuers ativos`);
activeIssuers.forEach(issuer => {
    console.log(`- ${issuer.account.name}: ${issuer.publicKey.toString()}`);
});
```

## Padrões de Design

### Uso do Campo URI

O campo `uri` deve apontar para:

1. **Documento DID** (padrão W3C):
```json
{
  "@context": "https://www.w3.org/ns/did/v1",
  "id": "did:sol:devnet:ISSUER_PUBKEY",
  "verificationMethod": [{
    "id": "did:sol:devnet:ISSUER_PUBKEY#key-1",
    "type": "Ed25519VerificationKey2020",
    "controller": "did:sol:devnet:ISSUER_PUBKEY",
    "publicKeyMultibase": "..."
  }]
}
```

2. **Metadados da Organização**:
```json
{
  "name": "Hub KYC Provider",
  "website": "https://hubkyc.com",
  "logo": "https://hubkyc.com/logo.png",
  "contact": "support@hubkyc.com",
  "certifications": ["ISO 27001", "SOC 2"]
}
```

### Ciclo de Vida do Issuer

```
┌─────────────────┐
│   REGISTRADO    │  (admin chama register_issuer)
│   is_active=T   │
└────────┬────────┘
         │
         │ pode emitir credenciais
         ▼
┌─────────────────┐
│      ATIVO      │  (operação normal)
│   is_active=T   │
└────────┬────────┘
         │
         │ admin chama set_issuer_active(false)
         ▼
┌─────────────────┐
│   DESATIVADO    │  (não pode emitir novas credenciais)
│   is_active=F   │
└─────────────────┘
```

## Arquivos Relacionados

- [network.rs](./network.doc.pt.md) - Rede onde issuers são registrados
- [credential.rs](./credential.doc.pt.md) - Credenciais emitidas por issuers
- [register_issuer.rs](../instructions/register_issuer.doc.pt.md) - Cria contas de issuer
- [set_issuer_active.rs](../instructions/set_issuer_active.doc.pt.md) - Ativa/desativa issuers
- [issue_credential.rs](../instructions/issue_credential.doc.pt.md) - Emite credenciais
