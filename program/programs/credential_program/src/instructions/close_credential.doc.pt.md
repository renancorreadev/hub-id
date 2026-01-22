# close_credential.rs - Documentação de Fechamento de Credencial

## Visão Geral

A instrução `close_credential` fecha uma conta de credencial, recuperando o rent para a autoridade. Apenas credenciais revogadas ou expiradas podem ser fechadas - isso previne exclusão acidental de credenciais válidas.

## Estrutura de Accounts

```rust
#[derive(Accounts)]
pub struct CloseCredential<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
    )]
    pub network: Account<'info, CredentialNetwork>,

    /// CHECK: This is the credential holder
    pub holder: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [UserCredential::SEED, holder.key().as_ref()],
        bump = credential.bump,
        close = authority,
    )]
    pub credential: Account<'info, UserCredential>,
}
```

## Conceitos de Rust Explicados

### 1. O Atributo `close`

```rust
#[account(
    mut,
    seeds = [...],
    bump = credential.bump,
    close = authority,  // Esta é a mágica
)]
pub credential: Account<'info, UserCredential>,
```

**O que `close = authority` faz**:
1. Transfere todos os lamports de `credential` para `authority`
2. Define dados da conta como zero
3. Define owner da conta como system program
4. Marca conta como não inicializada

Isso acontece automaticamente ao final da instrução.

### 2. Referência de Network Sem Constraints

```rust
#[account(
    seeds = [CredentialNetwork::SEED],
    bump = network.bump,
)]
pub network: Account<'info, CredentialNetwork>,
```

Network é referenciada mas NÃO `mut` - apenas lida para verificar status de admin.

## Função Handler

```rust
pub fn close_credential(ctx: Context<CloseCredential>) -> Result<()> {
    let credential = &ctx.accounts.credential;
    let network = &ctx.accounts.network;
    let authority = ctx.accounts.authority.key();

    // Apenas holder ou admin pode fechar
    let is_holder = authority == credential.holder;
    let is_admin = authority == network.admin;

    require!(
        is_holder || is_admin,
        CredentialError::UnauthorizedAdmin
    );

    // Só pode fechar credenciais revogadas ou expiradas
    let clock = Clock::get()?;
    let is_revoked = credential.status == CredentialStatus::Revoked;
    let is_expired = credential.is_expired(clock.unix_timestamp);

    require!(
        is_revoked || is_expired,
        CredentialError::CredentialStillActive
    );

    let rent_reclaimed = ctx.accounts.credential.to_account_info().lamports();

    emit!(CredentialClosed {
        holder: credential.holder,
        credential_pda: ctx.accounts.credential.key(),
        rent_reclaimed,
        closed_by: authority,
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Credential closed: holder={}, rent_reclaimed={}",
        credential.holder,
        rent_reclaimed
    );

    Ok(())
}
```

### Operações Chave

#### Autorização Dupla
```rust
let is_holder = authority == credential.holder;
let is_admin = authority == network.admin;

require!(is_holder || is_admin, CredentialError::UnauthorizedAdmin);
```

Holder ou admin pode fechar.

#### Validação de Status
```rust
let is_revoked = credential.status == CredentialStatus::Revoked;
let is_expired = credential.is_expired(clock.unix_timestamp);

require!(is_revoked || is_expired, CredentialError::CredentialStillActive);
```

**Importante**: Usa o método `is_expired()` que verifica:
- `expires_at > 0` (tem expiração)
- `current_timestamp > expires_at` (passou da expiração)

#### Cálculo de Rent
```rust
let rent_reclaimed = ctx.accounts.credential.to_account_info().lamports();
```

Obtém saldo atual de lamports antes do fechamento.

## Uso no Cliente (TypeScript)

```typescript
// Derivar PDAs
const [networkPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential_network")],
    program.programId
);

const [credentialPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential"), holderPubkey.toBuffer()],
    program.programId
);

// Fechar como holder
await program.methods
    .closeCredential()
    .accounts({
        authority: holderWallet.publicKey,
        network: networkPda,
        holder: holderPubkey,
        credential: credentialPda,
    })
    .rpc();

// Ou fechar como admin
await program.methods
    .closeCredential()
    .accounts({
        authority: adminWallet.publicKey,
        network: networkPda,
        holder: holderPubkey,
        credential: credentialPda,
    })
    .rpc();
```

## Matriz de Fechamento

| Status | Pode Fechar? |
|--------|--------------|
| Active + Não Expirada | ❌ Não |
| Active + Expirada | ✅ Sim |
| Revoked | ✅ Sim |
| Suspended | ❌ Não (precisa revogar primeiro) |

## Fluxo de Fechamento

```
┌───────────────────┐
│   Credencial      │
│(revogada/expirada)│
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ Verificar Auth    │
│ holder OU admin   │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ Verificar Status  │
│ revoked OU expired│
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│  Emitir Evento    │
│ (valor do rent)   │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│  Anchor Close     │
│ (transferência   │
│ auto de lamports) │
└───────────────────┘
```

## Por Que Fechar Credenciais?

1. **Recuperar rent**: ~0.003 SOL por credencial
2. **Privacidade**: Remover registro on-chain
3. **Limpeza**: Reduzir dados do indexador
4. **Conformidade LGPD**: "Direito ao esquecimento"

## Economia de Rent

```
Tamanho da credencial: ~508 bytes
Rent por byte: ~0.00000696 SOL
Rent total: ~0.0035 SOL por credencial

1000 credenciais = 3.5 SOL bloqueados
Fechar recupera este SOL
```

## Considerações de Segurança

1. **Verificação de status**: Não pode fechar credenciais ativas
2. **Autorização**: Apenas holder ou admin
3. **Irreversível**: Uma vez fechada, dados são perdidos
4. **Evento emitido**: Trilha de auditoria completa

## Fechamento em Lote (Admin)

```typescript
// Obter todas credenciais fecháveis
const credentials = await program.account.userCredential.all();
const clock = await connection.getBlockTime(await connection.getSlot());

const closable = credentials.filter(c =>
    c.account.status.revoked ||
    (c.account.expiresAt.toNumber() > 0 &&
     clock > c.account.expiresAt.toNumber())
);

// Construir instruções de fechamento
const instructions = await Promise.all(
    closable.map(async (cred) => {
        const [credPda] = PublicKey.findProgramAddressSync(
            [Buffer.from("credential"), cred.account.holder.toBuffer()],
            program.programId
        );
        return program.methods
            .closeCredential()
            .accounts({
                authority: adminWallet.publicKey,
                network: networkPda,
                holder: cred.account.holder,
                credential: credPda,
            })
            .instruction();
    })
);

// Executar em lotes
// ...
```

## Erros Comuns

| Erro | Causa | Solução |
|------|-------|---------|
| `UnauthorizedAdmin` | Não é holder ou admin | Use carteira correta |
| `CredentialStillActive` | Credencial não revogada/expirada | Revogue primeiro ou aguarde |
| `AccountNotFound` | Já fechada | N/A |

## Arquivos Relacionados

- [credential.rs](../state/credential.doc.pt.md) - Estrutura da credencial
- [revoke_credential.rs](./revoke_credential.doc.pt.md) - Torna fechável
- [verify_credential.rs](./verify_credential.doc.pt.md) - Verifica expiração
- [events.rs](../events.doc.pt.md) - Evento CredentialClosed
