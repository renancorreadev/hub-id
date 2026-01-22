# initialize_network.rs - Documentação de Inicialização da Rede

## Visão Geral

A instrução `initialize_network` cria a conta singleton CredentialNetwork. É chamada uma vez ao fazer deploy do protocolo e configura a configuração global.

## Estrutura de Accounts

```rust
#[derive(Accounts)]
pub struct InitializeNetwork<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        init,
        payer = admin,
        space = 8 + CredentialNetwork::INIT_SPACE,
        seeds = [CredentialNetwork::SEED],
        bump,
    )]
    pub network: Account<'info, CredentialNetwork>,

    pub system_program: Program<'info, System>,
}
```

## Conceitos de Rust Explicados

### 1. A Macro `#[derive(Accounts)]`

```rust
#[derive(Accounts)]
pub struct InitializeNetwork<'info> { ... }
```

**O que faz**:
- Gera código de deserialização de contas
- Implementa trait `Accounts`
- Habilita validação automática

### 2. Parâmetro de Lifetime `'info`

```rust
pub struct InitializeNetwork<'info> { ... }
```

**Propósito**: O lifetime `'info` diz ao Rust que todas as referências de conta vivem pela mesma duração das informações de conta da transação.

### 3. Atributos de Conta

#### `#[account(mut)]`
```rust
#[account(mut)]
pub admin: Signer<'info>,
```
- `mut` = conta pode ser modificada (lamports diminuirão devido ao pagamento de rent)
- `Signer` = deve assinar a transação

#### `#[account(init, ...)]`
```rust
#[account(
    init,
    payer = admin,
    space = 8 + CredentialNetwork::INIT_SPACE,
    seeds = [CredentialNetwork::SEED],
    bump,
)]
pub network: Account<'info, CredentialNetwork>,
```

| Atributo | Propósito |
|----------|-----------|
| `init` | Criar nova conta |
| `payer = admin` | Quem paga o rent |
| `space = ...` | Bytes a alocar |
| `seeds = [...]` | Seeds para derivação de PDA |
| `bump` | Encontra bump válido automaticamente |

### 4. Cálculo de Space

```rust
space = 8 + CredentialNetwork::INIT_SPACE
```

**Por que 8 +?** Anchor adiciona discriminador de 8 bytes para identificar o tipo de conta.

`INIT_SPACE` é calculado automaticamente por `#[derive(InitSpace)]` na struct.

### 5. System Program

```rust
pub system_program: Program<'info, System>,
```

Necessário para:
- Criar contas
- Transferir lamports
- Qualquer operação em nível de sistema

## Função Handler

```rust
pub fn initialize_network(
    ctx: Context<InitializeNetwork>,
    network_name: String,
    credential_fee_lamports: u64,
) -> Result<()> {
    require!(network_name.len() <= 64, CredentialError::NameTooLong);

    let network = &mut ctx.accounts.network;
    let clock = Clock::get()?;

    network.admin = ctx.accounts.admin.key();
    network.name = network_name;
    network.credential_fee_lamports = credential_fee_lamports;
    network.total_credentials_issued = 0;
    network.active_credentials = 0;
    network.total_issuers = 0;
    network.is_active = true;
    network.created_at = clock.unix_timestamp;
    network.bump = ctx.bumps.network;

    emit!(NetworkInitialized {
        admin: ctx.accounts.admin.key(),
        name: network.name.clone(),
        credential_fee_lamports,
        timestamp: clock.unix_timestamp,
    });

    msg!("Credential Network initialized: {}", network.name);

    Ok(())
}
```

### Operações Chave Explicadas

#### Validação de Input
```rust
require!(network_name.len() <= 64, CredentialError::NameTooLong);
```
Usa macro `require!` - se falso, retorna o erro.

#### Obtendo Referência Mutável
```rust
let network = &mut ctx.accounts.network;
```
`&mut` permite modificar os dados da conta.

#### Clock Sysvar
```rust
let clock = Clock::get()?;
```
- Obtém hora atual on-chain
- `?` propaga erros

#### Definindo Campos da Conta
```rust
network.admin = ctx.accounts.admin.key();
network.bump = ctx.bumps.network;
```
- `.key()` obtém a Pubkey
- `ctx.bumps.network` é o bump encontrado automaticamente

#### Emissão de Evento
```rust
emit!(NetworkInitialized { ... });
```
Loga um evento para indexadores off-chain.

#### Logging de Debug
```rust
msg!("Credential Network initialized: {}", network.name);
```
Escreve nos logs da transação (útil para debugging).

## Uso no Cliente (TypeScript)

```typescript
import { Program } from "@coral-xyz/anchor";
import { PublicKey, SystemProgram } from "@solana/web3.js";

// Derivar o PDA da rede
const [networkPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential_network")],
    program.programId
);

// Chamar a instrução
await program.methods
    .initializeNetwork(
        "Hub Credential Network",  // network_name
        new BN(1000000)            // credential_fee_lamports (0.001 SOL)
    )
    .accounts({
        admin: wallet.publicKey,
        network: networkPda,
        systemProgram: SystemProgram.programId,
    })
    .rpc();
```

## Considerações de Segurança

1. **Inicialização única**: Seeds de PDA garantem que apenas uma rede pode existir
2. **Admin é o inicializador**: Primeiro a chamar se torna admin
3. **Não pode ser re-inicializado**: Constraint `init` previne sobrescrita

## Erros Comuns

| Erro | Causa | Solução |
|------|-------|---------|
| `AccountAlreadyInUse` | Rede já inicializada | Use a rede existente |
| `NameTooLong` | Nome > 64 chars | Use nome mais curto |
| `InsufficientFunds` | Pagador sem SOL | Financie a carteira |

## Arquivos Relacionados

- [network.rs](../state/network.doc.pt.md) - Estrutura da conta
- [events.rs](../events.doc.pt.md) - Evento NetworkInitialized
- [lib.rs](../lib.doc.pt.md) - Ponto de entrada da instrução
