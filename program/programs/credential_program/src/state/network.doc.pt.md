# network.rs - Documentação da Conta de Configuração da Rede

## Visão Geral

O arquivo `network.rs` define a conta **CredentialNetwork** - a conta singleton de configuração que armazena configurações globais para todo o protocolo de credenciais. Existe apenas UMA conta de rede por programa deployado.

## Estrutura do Arquivo

```rust
use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace)]
pub struct CredentialNetwork {
    // ... campos
}

impl CredentialNetwork {
    pub const SEED: &'static [u8] = b"credential_network";
}
```

## Conceitos de Rust Explicados

### 1. A Struct de Conta

```rust
#[account]
#[derive(InitSpace)]
pub struct CredentialNetwork {
    /// Autoridade admin da rede
    pub admin: Pubkey,

    /// Nome da rede (ex: "Hub Credential Network")
    #[max_len(64)]
    pub name: String,

    /// Taxa para emitir credenciais (em lamports)
    pub credential_fee_lamports: u64,

    /// Total de credenciais emitidas
    pub total_credentials_issued: u64,

    /// Total de credenciais ativas
    pub active_credentials: u64,

    /// Total de issuers registrados
    pub total_issuers: u64,

    /// Status da rede
    pub is_active: bool,

    /// Timestamp de criação
    pub created_at: i64,

    /// Bump para derivação de PDA
    pub bump: u8,
}
```

### 2. Detalhamento dos Tipos de Campo

| Campo | Tipo | Tamanho | Propósito |
|-------|------|---------|-----------|
| `admin` | `Pubkey` | 32 bytes | Autoridade que pode gerenciar a rede |
| `name` | `String` | 4+64 bytes | Identificador legível da rede |
| `credential_fee_lamports` | `u64` | 8 bytes | Taxa cobrada por operação de credencial |
| `total_credentials_issued` | `u64` | 8 bytes | Contador de todas credenciais já emitidas |
| `active_credentials` | `u64` | 8 bytes | Contador de credenciais válidas atualmente |
| `total_issuers` | `u64` | 8 bytes | Contador de issuers registrados |
| `is_active` | `bool` | 1 byte | Switch de pausa de emergência |
| `created_at` | `i64` | 8 bytes | Timestamp Unix de criação |
| `bump` | `u8` | 1 byte | Seed de bump do PDA |

### 3. Comentários de Documentação

```rust
/// Autoridade admin da rede
pub admin: Pubkey,
```

A sintaxe `///` cria **comentários de documentação** que:
- Aparecem na documentação gerada do Rust (`cargo doc`)
- Mostram em tooltips do IDE
- São incluídos no IDL para bibliotecas cliente

### 4. O Atributo `#[max_len(64)]`

```rust
#[max_len(64)]
pub name: String,
```

Isso diz ao derive `InitSpace` do Anchor:
- Comprimento máximo da string é 64 caracteres
- Alocar 4 bytes (prefixo de comprimento) + 64 bytes = 68 bytes

**Por que strings precisam de prefixo de comprimento**:
```
Layout de memória:
[4 bytes: comprimento][bytes variáveis: conteúdo]
     ↓
[0x0A 0x00 0x00 0x00]["Hub Network"]
        10 bytes         conteúdo
```

### 5. Timestamps e Solana Clock

```rust
pub created_at: i64,
```

- Usa `i64` para timestamps Unix (segundos desde 1970)
- Obtido via `Clock::get()?.unix_timestamp` nas instruções
- Com sinal (`i64`) porque o clock da Solana retorna valores com sinal

### 6. O Campo Bump

```rust
pub bump: u8,
```

**O que é um bump?**
- PDAs são derivados de seeds, mas nem todas combinações de seeds produzem endereços válidos
- Anchor encontra um valor "bump" (0-255) que torna o endereço válido
- Armazenar o bump evita recalculá-lo a cada instrução

**Como bumps funcionam**:
```rust
// Derivação:
seeds = [b"credential_network"]
bump = 254  // Encontrado tentando 255, 254, ... até válido

// Cálculo completo do PDA:
PDA = hash(seeds + [bump] + program_id)
```

### 7. Definição de Seed Constante

```rust
impl CredentialNetwork {
    pub const SEED: &'static [u8] = b"credential_network";
}
```

**Por que definir como constante?**
- Fonte única de verdade para o seed
- Usado tanto na criação quanto validação de conta
- Previne erros de digitação pelo código

**Lifetime `'static`**:
- `&'static [u8]` significa que a referência vive por todo o programa
- Literais de string são automaticamente `'static`

## Conceitos Solana

### Padrão Singleton

A conta de rede é um **singleton** - apenas uma instância existe:

```rust
#[account(
    init,
    payer = admin,
    space = 8 + CredentialNetwork::INIT_SPACE,
    seeds = [CredentialNetwork::SEED],  // Apenas o seed, sem parte dinâmica
    bump,
)]
pub network: Account<'info, CredentialNetwork>,
```

Como o seed é fixo (`b"credential_network"`), apenas um PDA pode ser derivado.

### Cálculo de Espaço da Conta

```
8 bytes   - Discriminador Anchor (identifica tipo de conta)
32 bytes  - admin
68 bytes  - name (4 + 64)
8 bytes   - credential_fee_lamports
8 bytes   - total_credentials_issued
8 bytes   - active_credentials
8 bytes   - total_issuers
1 byte    - is_active
8 bytes   - created_at
1 byte    - bump
─────────────────────────
150 bytes total
```

### Padrão de Autoridade Admin

O campo `admin` permite:
1. **Verificações de autorização** em instruções
2. **Rotação de chave admin** via `transfer_admin`
3. **Pausa de emergência** via `set_network_active`

```rust
// Exemplo de verificação de autorização:
constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin
```

### Pausa da Rede (Circuit Breaker)

O campo `is_active` implementa uma parada de emergência:

```rust
// Verificação em instruções:
constraint = network.is_active @ CredentialError::NetworkNotActive
```

**Quando pausar**:
- Incidente de segurança detectado
- Bug descoberto requerendo correção
- Upgrade de protocolo em progresso

## Exemplos de Código

### Lendo Estado da Rede (Instrução)

```rust
pub fn some_instruction(ctx: Context<SomeContext>) -> Result<()> {
    let network = &ctx.accounts.network;

    // Verificar se rede está ativa
    require!(network.is_active, CredentialError::NetworkNotActive);

    // Ler estatísticas
    msg!("Total issuers: {}", network.total_issuers);
    msg!("Credenciais ativas: {}", network.active_credentials);

    Ok(())
}
```

### Atualizando Estatísticas da Rede

```rust
pub fn issue_credential(ctx: Context<IssueCredential>) -> Result<()> {
    let network = &mut ctx.accounts.network;

    // Incrementar contadores
    network.total_credentials_issued += 1;
    network.active_credentials += 1;

    Ok(())
}
```

### Cliente: Buscando Conta da Rede (TypeScript)

```typescript
// Derivar o PDA
const [networkPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential_network")],
    program.programId
);

// Buscar a conta
const network = await program.account.credentialNetwork.fetch(networkPda);

console.log("Nome da Rede:", network.name);
console.log("Admin:", network.admin.toString());
console.log("Está Ativa:", network.isActive);
console.log("Total de Issuers:", network.totalIssuers.toString());
```

## Decisões de Design

### Por Que Armazenar Estatísticas On-Chain?

| Abordagem | Prós | Contras |
|-----------|------|---------|
| Stats on-chain | Sempre precisas, atualizações atômicas | Usa espaço de armazenamento |
| Indexador off-chain | Sem custo de armazenamento | Pode estar dessincronizado |

Este programa armazena estatísticas básicas on-chain para:
- Acesso rápido sem indexador
- Consistência atômica
- Consultas simples do cliente

### Por Que Admin Único?

Para simplicidade, isso usa modelo de admin único. Para produção, considere:
- **Multisig**: Requerer múltiplas assinaturas
- **Timelock**: Atrasar ações de admin
- **Governança DAO**: Votação ponderada por tokens

## Arquivos Relacionados

- [credential.rs](./credential.doc.pt.md) - Credenciais de usuário gerenciadas pela rede
- [issuer.rs](./issuer.doc.pt.md) - Issuers registrados na rede
- [initialize_network.rs](../instructions/initialize_network.doc.pt.md) - Cria esta conta
- [transfer_admin.rs](../instructions/transfer_admin.doc.pt.md) - Muda admin
- [set_network_active.rs](../instructions/set_network_active.doc.pt.md) - Pausa/ativa
