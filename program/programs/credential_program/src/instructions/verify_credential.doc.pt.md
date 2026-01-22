# verify_credential.rs - Documentação de Verificação de Credencial

## Visão Geral

A instrução `verify_credential` verifica se a credencial de um holder é válida. É usada pelo Transfer Hook para verificar status de KYC antes de permitir transferências de tokens.

## Estrutura de Accounts

```rust
#[derive(Accounts)]
pub struct VerifyCredential<'info> {
    /// CHECK: This is just the holder address for PDA derivation
    pub holder: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [UserCredential::SEED, holder.key().as_ref()],
        bump = credential.bump,
    )]
    pub credential: Account<'info, UserCredential>,
}
```

## Conceitos de Rust Explicados

### 1. Requisitos Mínimos de Conta

```rust
pub holder: UncheckedAccount<'info>,
pub credential: Account<'info, UserCredential>,
```

**Por que tão simples?**
- Nenhum assinante necessário (qualquer um pode verificar)
- Sem verificações de admin/issuer
- Apenas precisa do holder para derivação de PDA e credencial para ler

### 2. Mutável para Atualização de Timestamp

```rust
#[account(mut)]
pub credential: Account<'info, UserCredential>,
```

A credencial é `mut` porque atualizamos `last_verified_at`.

## Função Handler

```rust
pub fn verify_credential(ctx: Context<VerifyCredential>) -> Result<()> {
    let credential = &mut ctx.accounts.credential;
    let clock = Clock::get()?;

    let mut is_valid = true;
    let mut reason = String::new();

    // Verificar se credencial está ativa
    if credential.status != CredentialStatus::Active {
        is_valid = false;
        reason = format!("Credential status is {:?}", credential.status);
    }

    // Verificar expiração
    if is_valid && credential.expires_at > 0 && clock.unix_timestamp > credential.expires_at {
        is_valid = false;
        reason = "Credential has expired".to_string();
    }

    // Atualizar timestamp de última verificação
    credential.last_verified_at = clock.unix_timestamp;

    // Emitir evento de verificação
    emit!(CredentialVerified {
        holder: ctx.accounts.holder.key(),
        credential_pda: credential.key(),
        is_valid,
        reason: reason.clone(),
        timestamp: clock.unix_timestamp,
    });

    // Retornar erro se não válida
    if !is_valid {
        if credential.expires_at > 0 && clock.unix_timestamp > credential.expires_at {
            return Err(CredentialError::CredentialExpired.into());
        }
        return Err(CredentialError::CredentialNotActive.into());
    }

    msg!("Credential verified: holder={}, valid={}", credential.holder, is_valid);

    Ok(())
}
```

### Operações Chave

#### Verificação de Status
```rust
if credential.status != CredentialStatus::Active {
    is_valid = false;
    reason = format!("Credential status is {:?}", credential.status);
}
```

Usa macro `format!` com `{:?}` (formato debug) porque `CredentialStatus` deriva `Debug`.

#### Verificação de Expiração
```rust
if is_valid && credential.expires_at > 0 && clock.unix_timestamp > credential.expires_at {
    is_valid = false;
    reason = "Credential has expired".to_string();
}
```

Avaliação de curto-circuito:
- `is_valid &&` - só verifica se ainda válida
- `expires_at > 0 &&` - pula se nunca expira

#### Atualização de Timestamp
```rust
credential.last_verified_at = clock.unix_timestamp;
```

Sempre atualiza, mesmo se inválida (para fins de rastreamento).

#### Evento Antes do Erro
```rust
emit!(CredentialVerified { ... });

if !is_valid {
    return Err(...);
}
```

Evento é emitido primeiro, depois erro é retornado. Isso garante que indexadores possam rastrear verificações falhas.

## Função Helper

```rust
/// Função helper para chamadas CPI de outros programas (como Transfer Hook)
pub fn is_credential_valid(credential: &UserCredential, current_timestamp: i64) -> bool {
    credential.is_valid(current_timestamp)
}
```

**Propósito**: Permite que outros programas verifiquem validade sem chamar a instrução.

**CPI (Cross-Program Invocation)**: Quando um programa chama outro.

## Uso no Cliente (TypeScript)

```typescript
// Derivar PDAs
const [credentialPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential"), holderPubkey.toBuffer()],
    program.programId
);

// Verificar credencial
try {
    await program.methods
        .verifyCredential()
        .accounts({
            holder: holderPubkey,
            credential: credentialPda,
        })
        .rpc();
    console.log("Credencial é válida!");
} catch (error) {
    console.log("Credencial é inválida:", error.message);
}
```

## Fluxo de Verificação

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Pedido de  │     │   Verificar  │     │  Resultado   │
│ Transferência│────>│  Credencial  │────>│              │
└──────────────┘     └──────────────┘     └──────────────┘
                           │
                           ├── Status == Active?
                           │
                           ├── Não Expirada?
                           │
                           └── Atualizar last_verified_at
```

## Integração com Transfer Hook

Em um programa Token-2022 Transfer Hook:

```rust
// Em transfer hook execute
pub fn execute(ctx: Context<Execute>) -> Result<()> {
    // Carregar credencial do remetente
    let sender_credential = UserCredential::try_deserialize(
        &mut &ctx.accounts.sender_credential.data.borrow()[..]
    )?;

    // Verificar validade
    let clock = Clock::get()?;
    if !sender_credential.is_valid(clock.unix_timestamp) {
        return Err(TransferHookError::InvalidSenderCredential.into());
    }

    // Fazer o mesmo para destinatário...

    Ok(())
}
```

## Considerações de Segurança

1. **Sem controle de acesso**: Qualquer um pode verificar (intencional)
2. **Somente leitura exceto timestamp**: Não pode modificar status da credencial
3. **Sempre atualiza timestamp**: Rastreia tentativas de verificação
4. **Retorna erro para inválida**: Previne falhas silenciosas

## Resultados de Verificação

| Status | Expiração | Resultado |
|--------|-----------|-----------|
| Active | Não expirada / 0 | ✅ Válida |
| Active | Expirada | ❌ CredentialExpired |
| Expired | Qualquer | ❌ CredentialNotActive |
| Revoked | Qualquer | ❌ CredentialNotActive |
| Suspended | Qualquer | ❌ CredentialNotActive |

## Erros Comuns

| Erro | Causa | Solução |
|------|-------|---------|
| `CredentialExpired` | Credencial passou da expiração | Renovar credencial |
| `CredentialNotActive` | Status não é Active | Emitir nova credencial |
| `AccountNotFound` | Sem credencial para o holder | Emitir credencial primeiro |

## Arquivos Relacionados

- [credential.rs](../state/credential.doc.pt.md) - Estrutura da credencial com método `is_valid()`
- [issue_credential.rs](./issue_credential.doc.pt.md) - Cria credenciais
- [refresh_credential.rs](./refresh_credential.doc.pt.md) - Estende expiração
- [events.rs](../events.doc.pt.md) - Evento CredentialVerified
