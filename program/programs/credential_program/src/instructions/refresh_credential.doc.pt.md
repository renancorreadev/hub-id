# refresh_credential.rs - Documentação de Renovação de Credencial

## Visão Geral

A instrução `refresh_credential` estende a data de expiração de uma credencial. Apenas o issuer original pode renovar credenciais que emitiu - isso permite renovação sem exigir re-verificação completa.

## Estrutura de Accounts

```rust
#[derive(Accounts)]
pub struct RefreshCredential<'info> {
    #[account(mut)]
    pub issuer_authority: Signer<'info>,

    #[account(
        seeds = [CredentialIssuer::SEED, issuer_authority.key().as_ref()],
        bump = issuer.bump,
        constraint = issuer.is_active @ CredentialError::IssuerNotActive,
        constraint = issuer.authority == issuer_authority.key() @ CredentialError::UnauthorizedIssuer,
    )]
    pub issuer: Account<'info, CredentialIssuer>,

    /// CHECK: This is just the holder address for PDA derivation
    pub holder: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [UserCredential::SEED, holder.key().as_ref()],
        bump = credential.bump,
        constraint = credential.issuer == issuer_authority.key() @ CredentialError::UnauthorizedIssuer,
    )]
    pub credential: Account<'info, UserCredential>,
}
```

## Conceitos de Rust Explicados

### 1. Verificação de Propriedade do Issuer

```rust
constraint = credential.issuer == issuer_authority.key() @ CredentialError::UnauthorizedIssuer
```

**Importante**: Apenas o issuer original que criou a credencial pode renová-la. Admin não pode renovar.

### 2. Sem Necessidade da Network

Diferente de outras instruções, refresh não precisa da conta network porque:
- Sem mudança de stats da rede
- Sem override de admin permitido
- Transação mais simples e rápida

## Função Handler

```rust
pub fn refresh_credential(
    ctx: Context<RefreshCredential>,
    new_expiry_timestamp: i64,
) -> Result<()> {
    let clock = Clock::get()?;
    let credential = &mut ctx.accounts.credential;

    // Validar nova expiração
    require!(
        new_expiry_timestamp == 0 || new_expiry_timestamp > clock.unix_timestamp,
        CredentialError::InvalidExpiry
    );

    // Só pode renovar credenciais Active ou Expired
    require!(
        credential.status == CredentialStatus::Active ||
        credential.status == CredentialStatus::Expired,
        CredentialError::CredentialRevoked
    );

    // Armazenar expiração anterior
    let previous_expiry = credential.expires_at;

    // Atualizar credencial
    credential.status = CredentialStatus::Active;
    credential.expires_at = new_expiry_timestamp;
    credential.last_verified_at = clock.unix_timestamp;

    emit!(CredentialRefreshed {
        holder: ctx.accounts.holder.key(),
        credential_pda: credential.key(),
        refreshed_by: ctx.accounts.issuer_authority.key(),
        previous_expiry,
        new_expiry: new_expiry_timestamp,
        timestamp: clock.unix_timestamp,
    });

    Ok(())
}
```

### Operações Chave

#### Restrição de Status
```rust
require!(
    credential.status == CredentialStatus::Active ||
    credential.status == CredentialStatus::Expired,
    CredentialError::CredentialRevoked
);
```

Pode renovar:
- **Active** - estender antes da expiração
- **Expired** - renovar após expiração

Não pode renovar:
- **Revoked** - deve emitir nova credencial
- **Suspended** - deve desbloquear primeiro

#### Reativação de Status
```rust
credential.status = CredentialStatus::Active;
```

Se credencial estava `Expired`, ela volta a ser `Active`.

#### Atualização de Timestamp
```rust
credential.last_verified_at = clock.unix_timestamp;
```

Atua como verificação implícita.

## Uso no Cliente (TypeScript)

```typescript
// Derivar PDAs
const [issuerPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("issuer"), issuerAuthority.toBuffer()],
    program.programId
);

const [credentialPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential"), holderPubkey.toBuffer()],
    program.programId
);

// Renovar por 1 ano
const umAnoAPartirDeAgora = Math.floor(Date.now() / 1000) + 31536000;

await program.methods
    .refreshCredential(new BN(umAnoAPartirDeAgora))
    .accounts({
        issuerAuthority: issuerWallet.publicKey,
        issuer: issuerPda,
        holder: holderPubkey,
        credential: credentialPda,
    })
    .rpc();

// Ou definir para nunca expirar
await program.methods
    .refreshCredential(new BN(0))
    .accounts({ ... })
    .rpc();
```

## Refresh vs Re-emissão

| Aspecto | Refresh | Re-emissão |
|---------|---------|------------|
| Cria nova conta | ❌ | ✅ (precisa revogar primeiro) |
| Muda expiração | ✅ | ✅ |
| Muda tipo | ❌ | ✅ |
| Muda issuer | ❌ | ✅ |
| Atualiza metadata_uri | ❌ | ✅ |
| Custo de rent | Nenhum | Novo rent |
| Quem pode fazer | Issuer original | Qualquer issuer |

## Fluxo de Renovação

```
┌──────────────┐
│    Issuer    │
│  (original)  │
└──────┬───────┘
       │
       ▼
┌──────────────┐     ┌──────────────┐
│   Status?    │────>│  Revoked?    │──> Erro
└──────┬───────┘     └──────────────┘
       │ Active/Expired
       ▼
┌──────────────┐
│ Definir Status│
│ = Active      │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│Atualizar Exp │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ Emitir Evento│
└──────────────┘
```

## Considerações de Segurança

1. **Apenas issuer**: Admin não pode renovar (previne extensão não autorizada)
2. **Issuer original**: Deve ser o mesmo issuer que criou
3. **Issuer deve estar ativo**: Issuers desativados não podem renovar
4. **Revogada não pode renovar**: Deve emitir nova credencial
5. **Expiração futura obrigatória**: Não pode definir datas passadas

## Erros Comuns

| Erro | Causa | Solução |
|------|-------|---------|
| `UnauthorizedIssuer` | Não é issuer original | Use issuer correto |
| `IssuerNotActive` | Issuer desativado | Contate admin |
| `CredentialRevoked` | Status é Revoked | Emita nova credencial |
| `InvalidExpiry` | Expiração no passado | Use timestamp futuro ou 0 |

## Casos de Uso

1. **Renovação anual**: Credenciais KYC frequentemente expiram anualmente
2. **Extensão de período de graça**: Usuário perdeu prazo de renovação
3. **Mudança de política**: Estender todas credenciais durante migração
4. **Extensão de emergência**: Problemas do sistema impediram renovação normal

## Arquivos Relacionados

- [credential.rs](../state/credential.doc.pt.md) - Estrutura da credencial
- [issue_credential.rs](./issue_credential.doc.pt.md) - Emissão inicial
- [verify_credential.rs](./verify_credential.doc.pt.md) - Verificações de validade
- [events.rs](../events.doc.pt.md) - Evento CredentialRefreshed
