# revoke_credential.rs - Documentação de Revogação de Credencial

## Visão Geral

A instrução `revoke_credential` marca uma credencial como revogada. Pode ser chamada pelo issuer que criou a credencial OU pelo admin da rede.

## Estrutura de Accounts

```rust
#[derive(Accounts)]
pub struct RevokeCredential<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        mut,
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
    )]
    pub network: Account<'info, CredentialNetwork>,

    #[account(
        mut,
        seeds = [CredentialIssuer::SEED, credential.issuer.as_ref()],
        bump = issuer.bump,
    )]
    pub issuer: Account<'info, CredentialIssuer>,

    /// CHECK: This is just the holder address for PDA derivation
    pub holder: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [UserCredential::SEED, holder.key().as_ref()],
        bump = credential.bump,
        constraint = credential.status == CredentialStatus::Active @ CredentialError::CredentialNotActive,
    )]
    pub credential: Account<'info, UserCredential>,
}
```

## Conceitos de Rust Explicados

### 1. Derivação Dinâmica de PDA a partir de Dados da Conta

```rust
#[account(
    mut,
    seeds = [CredentialIssuer::SEED, credential.issuer.as_ref()],
    bump = issuer.bump,
)]
pub issuer: Account<'info, CredentialIssuer>,
```

**Conceito crítico**: O PDA do issuer é derivado de `credential.issuer`, NÃO do assinante.

**Por quê?** Isso permite:
- Admin revogar (assinante é admin, mas precisamos da conta issuer para stats)
- Issuer revogar (assinante corresponde a credential.issuer)

### 2. Padrão de Autorização Dupla

```rust
let is_issuer = credential.issuer == ctx.accounts.authority.key();
let is_admin = network.admin == ctx.accounts.authority.key();

require!(
    is_issuer || is_admin,
    CredentialError::UnauthorizedIssuer
);
```

Ou o issuer original OU o admin pode revogar.

### 3. Subtração Saturante

```rust
issuer.active_credentials = issuer.active_credentials.saturating_sub(1);
network.active_credentials = network.active_credentials.saturating_sub(1);
```

**O que é `saturating_sub`?**
- Subtração normal pode dar overflow: `0 - 1` = panic ou wrap
- `saturating_sub(1)` retorna `0` se resultado seria negativo
- Previne bugs de underflow

### 4. Clone para Enum

```rust
let previous_status = credential.status.clone() as u8;
```

- `.clone()` cria uma cópia do enum
- `as u8` converte para o valor discriminante

## Função Handler

```rust
pub fn revoke_credential(
    ctx: Context<RevokeCredential>,
    reason: String,
) -> Result<()> {
    require!(reason.len() <= 200, CredentialError::ReasonTooLong);

    let clock = Clock::get()?;
    let credential = &mut ctx.accounts.credential;
    let issuer = &mut ctx.accounts.issuer;
    let network = &mut ctx.accounts.network;

    // Verificação de autorização
    let is_issuer = credential.issuer == ctx.accounts.authority.key();
    let is_admin = network.admin == ctx.accounts.authority.key();
    require!(is_issuer || is_admin, CredentialError::UnauthorizedIssuer);

    // Armazenar status anterior
    let previous_status = credential.status.clone() as u8;

    // Atualizar credencial
    credential.status = CredentialStatus::Revoked;
    credential.revocation_reason = reason.clone();

    // Atualizar stats
    issuer.active_credentials = issuer.active_credentials.saturating_sub(1);
    issuer.revoked_credentials += 1;
    network.active_credentials = network.active_credentials.saturating_sub(1);

    // Emitir eventos
    emit!(CredentialRevoked { ... });
    emit!(CredentialStatusChanged { ... });

    Ok(())
}
```

### Operações Chave

#### Validação de Motivo
```rust
require!(reason.len() <= 200, CredentialError::ReasonTooLong);
```

#### Atualização de Status
```rust
credential.status = CredentialStatus::Revoked;
credential.revocation_reason = reason.clone();
```

#### Emissão de Eventos Dupla
```rust
emit!(CredentialRevoked { ... });
emit!(CredentialStatusChanged { ... });
```

Ambos eventos são emitidos:
- `CredentialRevoked` - detalhes específicos de revogação
- `CredentialStatusChanged` - mudança genérica de status

## Uso no Cliente (TypeScript)

```typescript
// Derivar PDAs
const [networkPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential_network")],
    program.programId
);

const [issuerPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("issuer"), originalIssuerAuthority.toBuffer()],
    program.programId
);

const [credentialPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential"), holderPubkey.toBuffer()],
    program.programId
);

// Revogar como issuer
await program.methods
    .revokeCredential("Usuário solicitou exclusão")
    .accounts({
        authority: issuerWallet.publicKey,
        network: networkPda,
        issuer: issuerPda,
        holder: holderPubkey,
        credential: credentialPda,
    })
    .rpc();

// Ou revogar como admin
await program.methods
    .revokeCredential("Atividade fraudulenta detectada")
    .accounts({
        authority: adminWallet.publicKey,  // Admin assinante
        network: networkPda,
        issuer: issuerPda,                 // Ainda precisa do issuer original
        holder: holderPubkey,
        credential: credentialPda,
    })
    .rpc();
```

## Matriz de Autorização

| Chamador | Pode Revogar? | Notas |
|----------|---------------|-------|
| Issuer Original | ✅ | Fluxo normal |
| Admin da Rede | ✅ | Emergência/compliance |
| Issuer Diferente | ❌ | Não autorizado |
| Carteira Aleatória | ❌ | Não autorizado |

## Fluxo de Revogação

```
┌──────────────────┐
│   Autoridade     │
│  (issuer/admin)  │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Verificar Auth  │
│ is_issuer OU     │
│ is_admin         │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Atualizar Cred   │
│ status = Revoked │
│ reason = "..."   │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Atualizar Stats  │
│ active_creds -1  │
│ revoked_creds +1 │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Emitir Eventos  │
└──────────────────┘
```

## Considerações de Segurança

1. **Verificação de credencial ativa**: Apenas credenciais ativas podem ser revogadas
2. **Autorização dupla**: Issuer ou admin (flexibilidade)
3. **Motivo obrigatório**: Para trilhas de auditoria
4. **Atomicidade de stats**: Todos contadores atualizados juntos
5. **Issuer da credencial**: PDA derivado dos dados da credencial, não do assinante

## Erros Comuns

| Erro | Causa | Solução |
|------|-------|---------|
| `CredentialNotActive` | Já revogada/expirada | N/A - já tratado |
| `UnauthorizedIssuer` | Authority errada | Use carteira issuer ou admin |
| `ReasonTooLong` | Motivo > 200 chars | Encurte o motivo |
| `AccountNotFound` | Credencial não existe | Verifique endereço do holder |

## Arquivos Relacionados

- [credential.rs](../state/credential.doc.pt.md) - Estrutura da credencial
- [close_credential.rs](./close_credential.doc.pt.md) - Fechar após revogação
- [issue_credential.rs](./issue_credential.doc.pt.md) - Emissão original
- [events.rs](../events.doc.pt.md) - Evento CredentialRevoked
