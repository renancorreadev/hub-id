# set_issuer_active.rs - Documentação de Status do Issuer

## Visão Geral

A instrução `set_issuer_active` permite que o admin da rede ative ou desative issuers individuais. Isso fornece controle granular sobre quem pode emitir credenciais.

## Estrutura de Accounts

```rust
#[derive(Accounts)]
#[instruction(issuer_authority: Pubkey)]
pub struct SetIssuerActive<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
        constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin,
    )]
    pub network: Account<'info, CredentialNetwork>,

    #[account(
        mut,
        seeds = [CredentialIssuer::SEED, issuer_authority.as_ref()],
        bump = issuer.bump,
    )]
    pub issuer: Account<'info, CredentialIssuer>,
}
```

## Conceitos de Rust Explicados

### 1. O Atributo `#[instruction(...)]`

```rust
#[derive(Accounts)]
#[instruction(issuer_authority: Pubkey)]
pub struct SetIssuerActive<'info> { ... }
```

**O que faz**:
- Declara argumentos da instrução usados em constraints de conta
- `issuer_authority` vem da chamada da instrução
- Permite usar o argumento na derivação de seed

**Sem `#[instruction]`**: Você não poderia usar `issuer_authority` em seeds.

### 2. Usando Argumento da Instrução em Seeds

```rust
#[account(
    mut,
    seeds = [CredentialIssuer::SEED, issuer_authority.as_ref()],
    bump = issuer.bump,
)]
pub issuer: Account<'info, CredentialIssuer>,
```

O parâmetro `issuer_authority` é usado para derivar qual conta de issuer modificar.

## Função Handler

```rust
pub fn set_issuer_active(
    ctx: Context<SetIssuerActive>,
    _issuer_authority: Pubkey,  // Usado em constraints, não aqui
    is_active: bool,
) -> Result<()> {
    let issuer = &mut ctx.accounts.issuer;

    require!(
        issuer.is_active != is_active,
        CredentialError::IssuerAlreadyInState
    );

    let previous_status = issuer.is_active;
    issuer.is_active = is_active;

    let clock = Clock::get()?;

    emit!(IssuerStatusChanged {
        authority: issuer.authority,
        previous_status,
        new_status: is_active,
        changed_by: ctx.accounts.admin.key(),
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Issuer {} status changed: {} -> {}",
        issuer.authority,
        previous_status,
        is_active
    );

    Ok(())
}
```

### Operações Chave

#### Prefixo Underscore
```rust
_issuer_authority: Pubkey,  // Usado em constraints, não no corpo
```

O prefixo `_` diz ao Rust que esta variável é intencionalmente não usada no corpo da função.

#### Verificação de Idempotência
```rust
require!(
    issuer.is_active != is_active,
    CredentialError::IssuerAlreadyInState
);
```

#### Evento com Changed By
```rust
emit!(IssuerStatusChanged {
    authority: issuer.authority,
    changed_by: ctx.accounts.admin.key(),  // Quem fez a mudança
    ...
});
```

Registra qual admin fez a mudança para propósitos de auditoria.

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

// Desativar issuer
await program.methods
    .setIssuerActive(issuerAuthority, false)
    .accounts({
        admin: adminWallet.publicKey,
        network: networkPda,
        issuer: issuerPda,
    })
    .rpc();

// Reativar issuer
await program.methods
    .setIssuerActive(issuerAuthority, true)
    .accounts({
        admin: adminWallet.publicKey,
        network: networkPda,
        issuer: issuerPda,
    })
    .rpc();
```

## Efeito em Issuer Desativado

| Operação | Permitida? |
|----------|------------|
| Emitir novas credenciais | ❌ Não |
| Renovar credenciais existentes | ❌ Não |
| Revogar próprias credenciais | ✅ Sim (via admin) |
| Visualizar dados do issuer | ✅ Sim |

## Fluxo de Desativação

```
Issuer Ativo
┌─────────────────┐
│ is_active=true  │
│                 │
│ ✅ issue_credential
│ ✅ refresh_credential
└────────┬────────┘
         │
         │ Admin desativa
         ▼
Issuer Inativo
┌─────────────────┐
│ is_active=false │
│                 │
│ ❌ issue_credential
│ ❌ refresh_credential
│ ✅ credenciais ainda válidas
└────────┬────────┘
         │
         │ Admin reativa
         ▼
Issuer Ativo
```

## Quando Desativar

| Cenário | Ação |
|---------|------|
| Licença KYC expirou | Desativar até renovar |
| Violação de política | Desativar + investigar |
| Solicitação do issuer | Desativar temporariamente |
| Encerramento de negócio | Desativar permanentemente |
| Atividade suspeita | Desativar imediatamente |

## Credenciais Existentes

**Importante**: Desativar um issuer NÃO afeta credenciais existentes:
- Credenciais já emitidas permanecem válidas
- Expirarão normalmente
- Ainda podem ser revogadas
- Ainda podem ser verificadas

## Considerações de Segurança

1. **Apenas admin**: Apenas admin da rede pode mudar
2. **Issuer específico**: Muda um issuer, não todos
3. **Sem cascata**: Credenciais existentes não afetadas
4. **Reversível**: Pode reativar depois
5. **Trilha de auditoria**: Evento registra quem mudou

## Erros Comuns

| Erro | Causa | Solução |
|------|-------|---------|
| `UnauthorizedAdmin` | Não é admin | Use carteira admin |
| `IssuerAlreadyInState` | Já ativo/inativo | Verifique estado atual |
| `AccountNotFound` | Issuer não existe | Verifique pubkey da authority |

## Operações em Lote

Para desativar múltiplos issuers:

```typescript
// Obter todos os issuers
const issuers = await program.account.credentialIssuer.all();

// Construir instruções
const instructions = issuers
    .filter(i => i.account.isActive && deveDesativar(i))
    .map(issuer => {
        const [issuerPda] = PublicKey.findProgramAddressSync(
            [Buffer.from("issuer"), issuer.account.authority.toBuffer()],
            program.programId
        );
        return program.methods
            .setIssuerActive(issuer.account.authority, false)
            .accounts({
                admin: adminWallet.publicKey,
                network: networkPda,
                issuer: issuerPda,
            })
            .instruction();
    });

// Executar em lotes
for (const batch of chunk(instructions, 10)) {
    const tx = new Transaction().add(...await Promise.all(batch));
    await sendAndConfirmTransaction(connection, tx, [adminWallet]);
}
```

## Arquivos Relacionados

- [issuer.rs](../state/issuer.doc.pt.md) - Conta de issuer com campo is_active
- [register_issuer.rs](./register_issuer.doc.pt.md) - Cria issuers
- [issue_credential.rs](./issue_credential.doc.pt.md) - Verifica issuer ativo
- [events.rs](../events.doc.pt.md) - Evento IssuerStatusChanged
