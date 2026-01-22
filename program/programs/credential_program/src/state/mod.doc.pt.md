# state/mod.rs - Documentação do Ponto de Entrada do Módulo State

## Visão Geral

O arquivo `mod.rs` no diretório `state` é o **ponto de entrada do módulo** que organiza e exporta todas as definições de estado (contas) para o programa Solana Anchor.

## Conteúdo do Arquivo

```rust
pub mod credential;    // Definições da conta de credencial do usuário
pub mod issuer;        // Definições da conta de issuer
pub mod network;       // Conta de configuração da rede

pub use credential::*; // Re-exporta tudo de credential
pub use issuer::*;     // Re-exporta tudo de issuer
pub use network::*;    // Re-exporta tudo de network
```

## Conceitos de Rust Explicados

### 1. Declaração de Módulo (`mod`)

```rust
pub mod credential;
```

**O que isso faz**:
- Declara um submódulo chamado `credential`
- `pub` torna acessível de fora deste módulo
- Rust procura por:
  - `credential.rs` no mesmo diretório, OU
  - `credential/mod.rs` (para módulos aninhados)

**Sem `pub`**:
```rust
mod credential;  // Privado - só acessível dentro do módulo state
```

### 2. Re-exportações (`pub use`)

```rust
pub use credential::*;
```

**O que isso faz**:
- O `*` (importação glob) traz TODOS os itens públicos de `credential` para o escopo
- `pub use` re-exporta, tornando-os acessíveis aos importadores

**Por que usar re-exportações?**

Sem re-exportações, usuários devem escrever:
```rust
use crate::state::credential::UserCredential;
use crate::state::issuer::CredentialIssuer;
use crate::state::network::CredentialNetwork;
```

Com re-exportações, usuários podem escrever:
```rust
use crate::state::{UserCredential, CredentialIssuer, CredentialNetwork};
// Ou ainda mais simples:
use crate::state::*;
```

### 3. Hierarquia de Módulos

```
state/
├── mod.rs          <- Este arquivo (ponto de entrada)
├── credential.rs   <- UserCredential, CredentialType, CredentialStatus
├── issuer.rs       <- CredentialIssuer
└── network.rs      <- CredentialNetwork
```

O arquivo `mod.rs` atua como um "hub" que:
1. Declara quais submódulos existem
2. Controla visibilidade (público vs privado)
3. Re-exporta para acesso conveniente

## Conceitos Solana/Anchor

### State vs Instructions

Em programas Anchor, o código é tipicamente organizado em:

| Diretório | Propósito |
|-----------|-----------|
| `state/` | Definições de struct de contas (schemas de dados) |
| `instructions/` | Handlers de transação (lógica) |
| `error/` | Definições de erros customizados |
| `events/` | Definições de eventos |

### Estruturas de Dados de Conta

Arquivos de state definem **schemas de conta** - as estruturas de dados armazenadas on-chain:

```rust
#[account]           // Macro Anchor para dados de conta
#[derive(InitSpace)] // Calcula automaticamente espaço necessário
pub struct MinhaAccount {
    pub campo1: u64,
    pub campo2: Pubkey,
}
```

### Seeds de PDA em State

Cada struct de state tipicamente define sua seed de PDA:

```rust
impl CredentialNetwork {
    pub const SEED: &'static [u8] = b"credential_network";
}
```

Isso permite derivação consistente de PDA em todo o programa.

## Boas Práticas

### 1. Mantenha mod.rs Simples

O arquivo de módulo deve conter apenas:
- Declarações de módulo (`pub mod`)
- Re-exportações (`pub use`)

Evite colocar definições de struct ou lógica aqui.

### 2. Use Nomes de Módulo Descritivos

```rust
pub mod credential;  // Bom - descreve o que está dentro
pub mod types;       // Ruim - muito genérico
```

### 3. Considere Re-exportações Seletivas

Para módulos grandes, você pode querer re-exportações seletivas:

```rust
// Ao invés de:
pub use credential::*;

// Seja explícito:
pub use credential::{UserCredential, CredentialType, CredentialStatus};
```

Isso previne poluição de namespace e torna dependências mais claras.

## Padrões Comuns

### Importando em Outros Arquivos

De `lib.rs`:
```rust
pub mod state;
// Agora crate::state::UserCredential está disponível
```

De um arquivo de instrução:
```rust
use crate::state::{CredentialNetwork, UserCredential};
```

### Compilação Condicional

Às vezes você pode ver:
```rust
#[cfg(feature = "admin")]
pub mod admin_state;
```

Isso inclui condicionalmente um módulo baseado em features de compilação.

## Arquivos Relacionados

- [credential.rs](./credential.doc.pt.md) - Definições de credencial do usuário
- [issuer.rs](./issuer.doc.pt.md) - Definições de issuer
- [network.rs](./network.doc.pt.md) - Configuração da rede
