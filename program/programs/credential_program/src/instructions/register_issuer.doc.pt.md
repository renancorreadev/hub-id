# register_issuer.rs - Documentação de Registro de Issuer

## Visão Geral

A instrução `register_issuer` cria uma nova conta CredentialIssuer. Apenas o admin da rede pode registrar issuers, que ficam então autorizados a emitir credenciais para usuários.

## Estrutura de Accounts

```rust
#[derive(Accounts)]
pub struct RegisterIssuer<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        mut,
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
        constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin,
        constraint = network.is_active @ CredentialError::NetworkNotActive,
    )]
    pub network: Account<'info, CredentialNetwork>,

    /// CHECK: This is the issuer's wallet address
    pub issuer_authority: UncheckedAccount<'info>,

    #[account(
        init,
        payer = admin,
        space = 8 + CredentialIssuer::INIT_SPACE,
        seeds = [CredentialIssuer::SEED, issuer_authority.key().as_ref()],
        bump,
    )]
    pub issuer: Account<'info, CredentialIssuer>,

    pub system_program: Program<'info, System>,
}
```

## Conceitos de Rust Explicados

### 1. Múltiplas Constraints

```rust
#[account(
    mut,
    seeds = [CredentialNetwork::SEED],
    bump = network.bump,
    constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin,
    constraint = network.is_active @ CredentialError::NetworkNotActive,
)]
pub network: Account<'info, CredentialNetwork>,
```

**Múltiplas constraints**: Cada `constraint` é verificada sequencialmente. Se alguma falhar, o erro especificado é retornado.

**Sintaxe de erro `@`**:
```rust
constraint = condicao @ ErroCustomizado
```
Se `condicao` for falsa, retorna `ErroCustomizado`.

### 2. UncheckedAccount

```rust
/// CHECK: This is the issuer's wallet address
pub issuer_authority: UncheckedAccount<'info>,
```

**O que é UncheckedAccount?**
- Uma conta raw sem validação
- Deve documentar com comentário `/// CHECK:`
- Usado quando você só precisa da pubkey, não dos dados

**Por que usar aqui?**
- Precisamos apenas da chave pública do issuer
- A conta do issuer não precisa existir ainda
- Não há dados de conta para deserializar

### 3. Seeds de PDA Dinâmicos

```rust
seeds = [CredentialIssuer::SEED, issuer_authority.key().as_ref()]
```

**Detalhamento**:
- `CredentialIssuer::SEED` = `b"issuer"` (estático)
- `issuer_authority.key().as_ref()` = 32 bytes da pubkey (dinâmico)

Isso cria um PDA único para cada autoridade de issuer.

### 4. Método `.as_ref()`

```rust
issuer_authority.key().as_ref()
```

**O que faz**:
- `key()` retorna `Pubkey`
- `as_ref()` converte para `&[u8]` (slice de bytes)
- Necessário porque seeds devem ser `&[u8]`

## Função Handler

```rust
pub fn register_issuer(
    ctx: Context<RegisterIssuer>,
    issuer_name: String,
    issuer_uri: String,
) -> Result<()> {
    require!(issuer_name.len() <= 64, CredentialError::NameTooLong);
    require!(issuer_uri.len() <= 200, CredentialError::UriTooLong);

    let issuer = &mut ctx.accounts.issuer;
    let network = &mut ctx.accounts.network;
    let clock = Clock::get()?;

    issuer.authority = ctx.accounts.issuer_authority.key();
    issuer.name = issuer_name;
    issuer.uri = issuer_uri;
    issuer.credentials_issued = 0;
    issuer.active_credentials = 0;
    issuer.revoked_credentials = 0;
    issuer.is_active = true;
    issuer.can_issue_kyc = true;
    issuer.can_issue_accredited = true;
    issuer.registered_at = clock.unix_timestamp;
    issuer.bump = ctx.bumps.issuer;

    // Atualizar stats da rede
    network.total_issuers += 1;

    emit!(IssuerRegistered {
        authority: issuer.authority,
        name: issuer.name.clone(),
        uri: issuer.uri.clone(),
        timestamp: clock.unix_timestamp,
    });

    msg!("Issuer registered: {}", issuer.name);

    Ok(())
}
```

### Operações Chave

#### Validação de Input
```rust
require!(issuer_name.len() <= 64, CredentialError::NameTooLong);
require!(issuer_uri.len() <= 200, CredentialError::UriTooLong);
```

#### Capacidades Padrão
```rust
issuer.can_issue_kyc = true;
issuer.can_issue_accredited = true;
```
Novos issuers podem emitir todos os tipos de credencial por padrão.

#### Atualização de Estatísticas da Rede
```rust
network.total_issuers += 1;
```
Rastreia total de issuers para analytics.

#### Clonagem de String
```rust
name: issuer.name.clone()
```
`.clone()` cria uma cópia porque `String` não implementa `Copy`.

## Uso no Cliente (TypeScript)

```typescript
// Derivar PDAs
const [networkPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential_network")],
    program.programId
);

const [issuerPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("issuer"), issuerAuthority.toBuffer()],
    program.programId
);

// Registrar issuer
await program.methods
    .registerIssuer(
        "Hub KYC Provider",
        "https://hubkyc.com/did.json"
    )
    .accounts({
        admin: adminWallet.publicKey,
        network: networkPda,
        issuerAuthority: issuerAuthority,
        issuer: issuerPda,
        systemProgram: SystemProgram.programId,
    })
    .rpc();
```

## Fluxo de Autorização

```
┌─────────────────┐
│     Admin       │
│   (assinante)   │
└────────┬────────┘
         │ deve corresponder
         ▼
┌─────────────────┐
│    Network      │
│  (network.admin)│
└────────┬────────┘
         │ cria
         ▼
┌─────────────────┐
│    Issuer       │
│  (novo PDA)     │
└─────────────────┘
```

## Considerações de Segurança

1. **Apenas admin**: Apenas admin da rede pode registrar issuers
2. **Rede deve estar ativa**: Previne registro durante pausa
3. **Um issuer por authority**: Seeds de PDA garantem unicidade
4. **Permissões padrão**: Considere se todos os tipos devem ser habilitados por padrão

## Erros Comuns

| Erro | Causa | Solução |
|------|-------|---------|
| `UnauthorizedAdmin` | Chamador não é admin | Use carteira admin |
| `NetworkNotActive` | Rede está pausada | Despause a rede primeiro |
| `NameTooLong` | Nome > 64 chars | Encurte o nome |
| `UriTooLong` | URI > 200 chars | Use URI mais curta |
| `AccountAlreadyInUse` | Issuer já existe | Use authority diferente |

## Arquivos Relacionados

- [issuer.rs](../state/issuer.doc.pt.md) - Estrutura da conta de issuer
- [set_issuer_active.rs](./set_issuer_active.doc.pt.md) - Habilitar/desabilitar issuer
- [issue_credential.rs](./issue_credential.doc.pt.md) - Issuer cria credenciais
