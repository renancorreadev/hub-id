# lib.rs - Documentação do Ponto de Entrada do Programa

## Visão Geral

O arquivo `lib.rs` é o **ponto de entrada principal** de um programa Solana Anchor. Ele define:
- O ID do programa (endereço on-chain)
- Todas as instruções públicas que podem ser chamadas
- Declarações de módulos para organizar o código

## Estrutura do Arquivo

```rust
use anchor_lang::prelude::*;      // Importa o framework Anchor

pub mod error;                     // Módulo de definições de erros
pub mod events;                    // Módulo de definições de eventos
pub mod instructions;              // Módulo de handlers de instruções
pub mod state;                     // Módulo de definições de estado

use instructions::*;               // Importa todos os tipos de instruções

declare_id!("FaJ4X...");          // Declaração do ID do programa

#[program]                         // Macro do módulo do programa
pub mod credential_program {
    // ... instruções
}
```

## Conceitos de Rust Explicados

### 1. Sistema de Módulos (`mod` e `use`)

```rust
pub mod error;        // Declara um módulo público chamado "error"
pub mod events;       // Rust procura por error.rs ou error/mod.rs

use instructions::*;  // Importa tudo do módulo instructions
```

**O que é um módulo?**
- Módulos organizam código em unidades lógicas
- `pub mod` torna o módulo acessível a outros arquivos
- `use` traz itens para o escopo para não precisar de caminhos completos

### 2. O Padrão Prelude

```rust
use anchor_lang::prelude::*;
```

Um **prelude** é uma coleção de itens comumente usados. O `*` (importação glob) traz:
- `Pubkey` - Tipo de chave pública
- `Account` - Wrapper de conta
- `Context` - Contexto da transação
- `Result` - Tipo para tratamento de erros
- Macros e traits comuns

### 3. Macro `declare_id!`

```rust
declare_id!("FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt");
```

**Propósito**: Associa um identificador único ao seu programa.

**Como funciona**:
- Cria uma constante `ID` do tipo `Pubkey`
- O runtime da Solana usa isso para verificar o programa sendo chamado
- Deve corresponder ao keypair em `target/deploy/credential_program-keypair.json`

**Gerar um novo ID**:
```bash
solana-keygen grind --starts-with HUB:1
```

### 4. A Macro de Atributo `#[program]`

```rust
#[program]
pub mod credential_program {
    use super::*;

    pub fn initialize_network(...) -> Result<()> {
        // lógica da instrução
    }
}
```

**O que faz**:
- Marca este módulo como o despachante de instruções do programa
- Gera código boilerplate para:
  - Deserializar dados da instrução
  - Validar contas
  - Rotear para o handler correto

**`use super::*`** importa tudo do módulo pai (a raiz do crate).

### 5. Assinatura da Função de Instrução

```rust
pub fn initialize_network(
    ctx: Context<InitializeNetwork>,    // Contexto de contas
    network_name: String,                // Argumento da instrução
    credential_fee_lamports: u64,        // Argumento da instrução
) -> Result<()> {                        // Tipo de retorno
    instructions::initialize_network(ctx, network_name, credential_fee_lamports)
}
```

**Detalhamento**:

| Parte | Explicação |
|-------|------------|
| `pub fn` | Função pública (chamável externamente) |
| `ctx: Context<T>` | Contas necessárias para esta instrução |
| `String`, `u64` | Argumentos passados na transação |
| `Result<()>` | Retorna Ok(()) em sucesso ou Error |

### 6. Tipo Genérico Context

```rust
Context<InitializeNetwork>
```

A struct `Context` fornece:
- `ctx.accounts` - Referências de contas validadas
- `ctx.program_id` - A chave pública do programa
- `ctx.remaining_accounts` - Contas adicionais não verificadas
- `ctx.bumps` - Seeds de bump de PDAs

## Conceitos Solana

### Program Derived Addresses (PDAs)

PDAs são endereços determinísticos derivados de:
```
seeds + program_id -> endereço PDA
```

Usados para:
- Criar contas pertencentes ao programa
- Armazenar estado sem precisar de chave privada

### Fluxo de Instrução

```
Cliente                   Runtime Solana              Seu Programa
  |                            |                           |
  |-- Transação -------------->|                           |
  |   (dados da instrução)     |                           |
  |                            |-- Deserializar ---------->|
  |                            |   Validar contas          |
  |                            |                           |-- Executar
  |                            |<-- Resultado -------------|
  |<-- Confirmação ------------|                           |
```

### Modelo de Contas

Programas Solana são **stateless**. Todo estado é armazenado em **contas**:

```
Account {
    pubkey: Endereço da conta
    lamports: Saldo em SOL (1 SOL = 1B lamports)
    data: Array de bytes (seu estado serializado)
    owner: Programa que pode modificar esta conta
    executable: É um programa?
}
```

## Código Completo com Comentários

```rust
// Importa os itens comumente usados do framework Anchor
use anchor_lang::prelude::*;

// Declara submódulos - Rust procurará por estes arquivos:
// - error/mod.rs ou error.rs
// - events.rs
// - instructions/mod.rs ou instructions.rs
// - state/mod.rs ou state.rs
pub mod error;
pub mod events;
pub mod instructions;
pub mod state;

// Traz todos os itens públicos de instructions para o escopo
// Isso permite usar InitializeNetwork ao invés de instructions::InitializeNetwork
use instructions::*;

// Esta macro cria uma constante ID com o endereço do seu programa
// O runtime da Solana verifica se isso corresponde ao programa deployado
declare_id!("FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt");

// O atributo #[program] marca isso como o ponto de entrada de instruções
// Anchor gera código para:
// 1. Parsear dados de instrução recebidos
// 2. Deserializar e validar contas
// 3. Rotear para a função correta
#[program]
pub mod credential_program {
    // Importa tudo do escopo pai (a raiz do crate)
    use super::*;

    /// Inicializa a configuração da rede de credenciais
    ///
    /// Esta função cria a conta singleton da rede que armazena
    /// configuração global e estatísticas.
    ///
    /// # Argumentos
    /// * `ctx` - O contexto contendo contas validadas
    /// * `network_name` - Nome legível (máx 64 chars)
    /// * `credential_fee_lamports` - Taxa para operações
    ///
    /// # Retorna
    /// * `Result<()>` - Ok se sucesso, Error caso contrário
    pub fn initialize_network(
        ctx: Context<InitializeNetwork>,
        network_name: String,
        credential_fee_lamports: u64,
    ) -> Result<()> {
        // Delega para a implementação real no módulo instructions
        instructions::initialize_network(ctx, network_name, credential_fee_lamports)
    }

    // ... outras instruções seguem o mesmo padrão
}
```

## Padrões Comuns

### 1. Delegando para Módulos de Instrução

```rust
pub fn my_instruction(ctx: Context<MyInstruction>) -> Result<()> {
    instructions::my_instruction(ctx)
}
```

Este padrão:
- Mantém lib.rs limpo e legível
- Coloca lógica complexa em arquivos dedicados
- Facilita os testes

### 2. Comentários de Documentação

```rust
/// Este é um comentário de documentação
/// Aparece na documentação gerada
pub fn my_function() {}
```

Três barras (`///`) criam documentação que:
- Aparece em tooltips do IDE
- Gera docs HTML com `cargo doc`
- Aparece no IDL para bibliotecas cliente

## Testando

Execute testes com:
```bash
anchor test                      # Teste completo com validador local
anchor test --skip-local-validator  # Contra validador existente
```

## Compilando

```bash
anchor build                     # Compila o programa
anchor deploy                    # Deploy para o cluster configurado
```

## Arquivos Relacionados

- [error/mod.rs](./error/mod.doc.pt.md) - Definições de erros
- [events.rs](./events.doc.pt.md) - Definições de eventos
- [state/](./state/) - Estruturas de contas
- [instructions/](./instructions/) - Handlers de instruções
