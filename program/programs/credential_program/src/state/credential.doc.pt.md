# credential.rs - Documentação da Conta de Credencial do Usuário

## Visão Geral

O arquivo `credential.rs` define a estrutura da conta **UserCredential** - os dados principais que representam o status de KYC/verificação de um usuário on-chain. É isso que o Transfer Hook verifica para determinar se uma carteira pode transferir tokens.

## Estrutura do Arquivo

```rust
use anchor_lang::prelude::*;

pub enum CredentialType { ... }    // Tipos de credenciais
pub enum CredentialStatus { ... }  // Estados da credencial

#[account]
pub struct UserCredential { ... }  // A estrutura principal da conta

impl UserCredential { ... }        // Métodos na conta
```

## Conceitos de Rust Explicados

### 1. Enums (Enumerações)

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

**O que é um enum?**
- Um enum (enumeração) representa um tipo que pode ser uma de várias variantes
- Cada variante pode opcionalmente ter dados associados
- Neste caso, usamos valores discriminantes (`= 0`, `= 1`, etc.) para serialização

**Discriminantes Explícitos**:
```rust
KycBasic = 0,  // Armazenado como byte 0x00 on-chain
KycFull = 1,   // Armazenado como byte 0x01 on-chain
```

Isso garante:
- Serialização estável (não muda se reordenarmos variantes)
- Compatibilidade com cliente (TypeScript pode usar os mesmos números)
- Eficiência de espaço (armazenado como byte único)

### 2. Macros Derive

```rust
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
```

Cada macro derive adiciona funcionalidade:

| Derive | Propósito |
|--------|-----------|
| `AnchorSerialize` | Converter para bytes para armazenamento on-chain |
| `AnchorDeserialize` | Converter de bytes ao ler |
| `Clone` | Criar cópias com `.clone()` |
| `Copy` | Permitir cópia implícita (sem semântica de move) |
| `PartialEq` | Habilitar comparação `==` |
| `Eq` | Igualdade completa (todos valores comparáveis) |
| `InitSpace` | Calcular espaço de armazenamento automaticamente |
| `Debug` | Habilitar formatação `{:?}` |

### 3. Struct de Conta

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

**A Macro `#[account]`**:
- Marca esta struct como um tipo de dados de conta Solana
- Adiciona um discriminador de 8 bytes no início
- Habilita uso no wrapper `Account<'info, UserCredential>` do Anchor

**O Atributo `#[max_len(200)]`**:
- Diz ao `InitSpace` o comprimento máximo da string
- Strings usam 4 bytes para prefixo de comprimento + bytes de conteúdo
- `#[max_len(200)]` = 4 + 200 = 204 bytes

### 4. Tipos de Campo Explicados

| Tipo | Tamanho | Descrição |
|------|---------|-----------|
| `Pubkey` | 32 bytes | Chave pública Solana |
| `i64` | 8 bytes | Inteiro de 64 bits com sinal (para timestamps) |
| `u64` | 8 bytes | Inteiro de 64 bits sem sinal |
| `u8` | 1 byte | Inteiro de 8 bits sem sinal |
| `bool` | 1 byte | Booleano (true/false) |
| `String` | 4 + len | String dinâmica (prefixada com comprimento) |

### 5. Bloco de Implementação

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

**Constantes em `impl`**:
```rust
pub const SEED: &'static [u8] = b"credential";
```

- `const` - constante de tempo de compilação
- `&'static [u8]` - referência a uma slice de bytes que vive para sempre
- `b"credential"` - literal de string de bytes

**Métodos**:
```rust
pub fn is_valid(&self, current_timestamp: i64) -> bool
```

- `&self` - empresta a struct de forma imutável
- Retorna `bool` - true se a credencial é válida

## Conceitos Solana

### Program Derived Addresses (PDAs)

A conta de credencial usa um PDA derivado de:
```rust
seeds = [UserCredential::SEED, holder.key().as_ref()]
// = ["credential", <bytes_da_pubkey_do_holder>]
```

Isso significa:
- Cada carteira pode ter UMA conta de credencial
- O endereço é determinístico (pode ser calculado off-chain)
- Apenas o programa pode assinar por esta conta

### Cálculo de Espaço da Conta

Anchor calcula espaço com `InitSpace`:

```
8 bytes   - Discriminador Anchor
32 bytes  - holder (Pubkey)
32 bytes  - issuer (Pubkey)
1 byte    - credential_type
1 byte    - status
8 bytes   - issued_at
8 bytes   - expires_at
8 bytes   - last_verified_at
204 bytes - metadata_uri (4 + 200)
204 bytes - revocation_reason (4 + 200)
1 byte    - version
1 byte    - bump
─────────────────────────
508 bytes total
```

### Integração com Transfer Hook

O método `is_valid()` é usado pelo Transfer Hook:

```rust
// No transfer hook:
let credential = UserCredential::try_from_slice(&account_data)?;
if !credential.is_valid(Clock::get()?.unix_timestamp) {
    return Err(ErrorCode::InvalidCredential);
}
```

## Ciclo de Vida da Credencial

```
┌─────────────┐     ┌────────────┐     ┌─────────────┐
│   EMITIDA   │────>│   ATIVA    │────>│  EXPIRADA   │
│             │     │            │     │             │
└─────────────┘     └─────┬──────┘     └─────────────┘
                          │
                          │ revoke_credential
                          ▼
                    ┌────────────┐
                    │  REVOGADA  │
                    │            │
                    └────────────┘
```

## Exemplos de Código

### Criando uma Credencial (na instrução)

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

### Verificando Validade (cliente em TypeScript)

```typescript
const credential = await program.account.userCredential.fetch(credentialPda);

const now = Math.floor(Date.now() / 1000);
const isValid =
    credential.status.active !== undefined &&
    (credential.expiresAt.toNumber() === 0 ||
     credential.expiresAt.toNumber() > now);
```

## Arquivos Relacionados

- [issuer.rs](./issuer.doc.pt.md) - Issuer que cria credenciais
- [network.rs](./network.doc.pt.md) - Configuração da rede
- [issue_credential.rs](../instructions/issue_credential.doc.pt.md) - Lógica de emissão de credencial
- [verify_credential.rs](../instructions/verify_credential.doc.pt.md) - Lógica de verificação
