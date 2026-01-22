# error/mod.rs - Documentação de Definições de Erro

## Visão Geral

O arquivo `error/mod.rs` define todos os códigos de erro customizados para o programa de credenciais. Em programas Solana/Anchor, erros são representados como enums com códigos específicos e mensagens legíveis.

## Estrutura do Arquivo

```rust
use anchor_lang::prelude::*;

#[error_code]
pub enum CredentialError {
    #[msg("Mensagem de erro")]
    VarianteDeErro,
    // ...
}
```

## Conceitos de Rust Explicados

### 1. O Atributo `#[error_code]`

```rust
#[error_code]
pub enum CredentialError {
    // ...
}
```

**O que faz**:
- Converte o enum em códigos de erro compatíveis com Anchor
- Atribui códigos numéricos únicos (começando em 6000)
- Implementa traits necessários (`Error`, `Display`, etc.)
- Habilita uso com tipos de retorno `Result<T, Error>`

**Código gerado (simplificado)**:
```rust
impl From<CredentialError> for ProgramError {
    fn from(e: CredentialError) -> ProgramError {
        ProgramError::Custom(6000 + e as u32)
    }
}
```

### 2. O Atributo `#[msg("...")]`

```rust
#[msg("Network is not active")]
NetworkNotActive,
```

**O que faz**:
- Define a mensagem de erro legível
- Mostrada em logs e respostas de erro
- Ajuda desenvolvedores a debugar problemas

**Sem `#[msg]`**: Anchor usaria o nome da variante como mensagem.

### 3. Variantes do Enum de Erro

Cada variante representa uma condição de erro específica:

```rust
pub enum CredentialError {
    NetworkNotActive,      // Código: 6000
    IssuerNotAuthorized,   // Código: 6001
    IssuerNotActive,       // Código: 6002
    // ... e assim por diante
}
```

**Códigos de erro**:
- Começam em 6000 (convenção Anchor)
- Cada variante recebe o próximo número sequencial
- Clientes podem fazer match nesses códigos

## Categorias de Erro

### Erros de Autorização

| Erro | Código | Quando Lançado |
|------|--------|----------------|
| `UnauthorizedAdmin` | 6010 | Não-admin tenta ação de admin |
| `UnauthorizedIssuer` | 6011 | Não-issuer tenta ação de issuer |
| `IssuerNotAuthorized` | 6001 | Issuer não registrado |
| `IssuerCannotIssueType` | 6015 | Issuer sem capacidade |

### Erros de Validação de Estado

| Erro | Código | Quando Lançado |
|------|--------|----------------|
| `NetworkNotActive` | 6000 | Rede está pausada |
| `IssuerNotActive` | 6002 | Issuer está desativado |
| `CredentialNotActive` | 6005 | Credencial não está em status Ativo |
| `CredentialExpired` | 6006 | Credencial passou da expiração |
| `CredentialRevoked` | 6007 | Credencial foi revogada |

### Erros de Existência

| Erro | Código | Quando Lançado |
|------|--------|----------------|
| `CredentialAlreadyExists` | 6003 | Tentando criar duplicata |
| `CredentialNotFound` | 6004 | Conta de credencial não existe |

### Erros de Validação de Input

| Erro | Código | Quando Lançado |
|------|--------|----------------|
| `InvalidCredentialType` | 6008 | Valor de tipo de credencial desconhecido |
| `InvalidExpiry` | 6009 | Valor de timestamp inválido |
| `NameTooLong` | 6012 | Nome excede 64 chars |
| `UriTooLong` | 6013 | URI excede 200 chars |
| `ReasonTooLong` | 6014 | Razão excede 200 chars |

### Erros de Idempotência

| Erro | Código | Quando Lançado |
|------|--------|----------------|
| `SameAdmin` | 6017 | Transferindo admin para mesmo endereço |
| `NetworkAlreadyInState` | 6018 | Definindo mesmo status de rede |
| `IssuerAlreadyInState` | 6019 | Definindo mesmo status de issuer |
| `CredentialStillActive` | 6016 | Tentando fechar credencial ativa |

## Como Erros São Usados

### 1. Com Macro `require!`

```rust
require!(network.is_active, CredentialError::NetworkNotActive);
```

**Expande para**:
```rust
if !network.is_active {
    return Err(CredentialError::NetworkNotActive.into());
}
```

### 2. Com Constraints de Conta

```rust
#[account(
    constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin
)]
pub network: Account<'info, CredentialNetwork>,
```

A sintaxe `@` especifica qual erro lançar se a constraint falhar.

### 3. Retorno Manual de Erro

```rust
if alguma_condicao {
    return Err(CredentialError::InvalidExpiry.into());
}
```

### 4. Em Statements Match

```rust
let cred_type = match credential_type {
    0 => CredentialType::KycBasic,
    1 => CredentialType::KycFull,
    _ => return Err(CredentialError::InvalidCredentialType.into()),
};
```

## Tratamento de Erros Solana

### Estrutura de Código de Erro

Erros Solana/Anchor seguem este padrão:

```
+-------------------+
| Código de Erro: u32|  ex: 6000
+-------------------+
| Nome do Erro       |  ex: "NetworkNotActive"
+-------------------+
| Mensagem de Erro   |  ex: "Network is not active"
+-------------------+
```

### Propagação de Erro

```rust
pub fn my_instruction(ctx: Context<MyCtx>) -> Result<()> {
    // Erro propaga automaticamente pra cima
    validate_something()?;

    // Ou retornar erro explicitamente
    if condicao_ruim {
        return Err(CredentialError::SomeError.into());
    }

    Ok(())
}
```

### Tratamento de Erro no Cliente (TypeScript)

```typescript
try {
    await program.methods.someInstruction().rpc();
} catch (error) {
    if (error instanceof AnchorError) {
        console.log("Código do erro:", error.error.errorCode.number);
        console.log("Nome do erro:", error.error.errorCode.code);
        console.log("Mensagem de erro:", error.error.errorMessage);

        // Tratar erros específicos
        if (error.error.errorCode.code === "NetworkNotActive") {
            console.log("A rede está atualmente pausada");
        }
    }
}
```

### Fazendo Match em Códigos de Erro

```typescript
const ERROR_CODES = {
    NetworkNotActive: 6000,
    IssuerNotAuthorized: 6001,
    // ...
};

if (error.error.errorCode.number === ERROR_CODES.NetworkNotActive) {
    // Tratar rede pausada
}
```

## Boas Práticas

### 1. Mensagens de Erro Descritivas

```rust
// Bom - explica o que está errado
#[msg("Issuer cannot issue this credential type")]
IssuerCannotIssueType,

// Ruim - muito vago
#[msg("Invalid")]
Invalid,
```

### 2. Tipos de Erro Granulares

```rust
// Bom - erros específicos
CredentialExpired,
CredentialRevoked,
CredentialNotActive,

// Ruim - um catch-all
InvalidCredential,
```

### 3. Nomenclatura Consistente

```rust
// Bom - padrão consistente
NetworkNotActive,
IssuerNotActive,
CredentialNotActive,

// Ruim - inconsistente
NetworkPaused,
IssuerDisabled,
CredentialInvalid,
```

### 4. Use Constraints Onde Possível

```rust
// Preferido - verificado na deserialização
#[account(
    constraint = network.is_active @ CredentialError::NetworkNotActive
)]

// Também válido - verificado na lógica
require!(network.is_active, CredentialError::NetworkNotActive);
```

## Referência Completa de Erros

| Variante | Código | Mensagem |
|----------|--------|----------|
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

## Arquivos Relacionados

- [lib.rs](../lib.doc.pt.md) - Usa erros nos handlers de instrução
- [instructions/](../instructions/) - Onde erros são lançados
- [events.rs](../events.doc.pt.md) - Eventos emitidos junto com erros
