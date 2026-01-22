# transfer_admin.rs - Documentação de Transferência de Admin

## Visão Geral

A instrução `transfer_admin` permite que o admin atual da rede transfira controle para uma nova carteira. Isso é crítico para segurança (rotação de chaves) e continuidade operacional.

## Estrutura de Accounts

```rust
#[derive(Accounts)]
pub struct TransferAdmin<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    /// CHECK: This is the new admin wallet
    pub new_admin: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
        constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin,
    )]
    pub network: Account<'info, CredentialNetwork>,
}
```

## Conceitos de Rust Explicados

### 1. Verificação Simples de Admin

```rust
constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin
```

Apenas o admin atual pode transferir direitos de admin.

### 2. UncheckedAccount para Novo Admin

```rust
/// CHECK: This is the new admin wallet
pub new_admin: UncheckedAccount<'info>,
```

O novo admin não precisa assinar ou ter estrutura de conta específica - é apenas uma pubkey a registrar.

## Função Handler

```rust
pub fn transfer_admin(ctx: Context<TransferAdmin>) -> Result<()> {
    let network = &mut ctx.accounts.network;
    let previous_admin = network.admin;
    let new_admin = ctx.accounts.new_admin.key();

    require!(
        previous_admin != new_admin,
        CredentialError::SameAdmin
    );

    network.admin = new_admin;

    let clock = Clock::get()?;

    emit!(AdminTransferred {
        previous_admin,
        new_admin,
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Admin transferred: {} -> {}",
        previous_admin,
        new_admin
    );

    Ok(())
}
```

### Operações Chave

#### Verificação de Idempotência
```rust
require!(
    previous_admin != new_admin,
    CredentialError::SameAdmin
);
```

Previne transferir para o mesmo endereço (no-op que desperdiçaria taxas de transação).

#### Atribuição Simples
```rust
network.admin = new_admin;
```

O campo admin é apenas uma `Pubkey` - não precisa de lógica complexa.

## Uso no Cliente (TypeScript)

```typescript
// Derivar PDA da rede
const [networkPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential_network")],
    program.programId
);

// Transferir admin para nova carteira
await program.methods
    .transferAdmin()
    .accounts({
        admin: currentAdminWallet.publicKey,
        newAdmin: newAdminPubkey,
        network: networkPda,
    })
    .signers([currentAdminWallet])
    .rpc();
```

## Fluxo de Transferência

```
┌──────────────────┐
│   Admin Atual    │
│   (assinante)    │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Verificar: admin │
│ == network.admin │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Verificar: old   │
│        != new    │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Atualizar:      │
│  network.admin   │
│  = new_admin     │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Emitir Evento   │
└──────────────────┘
```

## Considerações de Segurança

### 1. Sem Aceitação Necessária
O novo admin não precisa aceitar - ganha controle imediatamente. Esta é uma escolha de design:
- **Prós**: Mais simples, transferência mais rápida
- **Contras**: Pode transferir para endereço errado

### 2. Irreversível
Uma vez transferido, apenas o novo admin pode transferir novamente. Se transferido para endereço errado:
- Contatar dono do novo admin, OU
- Fundos podem ficar permanentemente inacessíveis

### 3. Boas Práticas de Rotação de Chaves
```
1. Gerar novo keypair offline
2. Verificar novo endereço múltiplas vezes
3. Testar com operação pequena primeiro
4. Armazenar novo keypair com segurança
5. Executar transferência
6. Verificar que novo admin pode operar
```

## Quando Transferir Admin

| Cenário | Ação Recomendada |
|---------|------------------|
| Chave comprometida | Transferir imediatamente |
| Membro saindo da equipe | Transferir para novo membro |
| Upgrade para multisig | Transferir para programa multisig |
| Rotação regular | Transferir periodicamente (mensal/trimestral) |

## Erros Comuns

| Erro | Causa | Solução |
|------|-------|---------|
| `UnauthorizedAdmin` | Assinante não é admin atual | Use carteira admin |
| `SameAdmin` | Novo admin igual ao atual | Use endereço diferente |

## Melhorias Futuras

Para produção, considere implementar:

1. **Transferência em duas etapas**:
   ```rust
   // Etapa 1: Admin atual propõe
   pub fn propose_admin(new_admin: Pubkey)

   // Etapa 2: Novo admin aceita
   pub fn accept_admin()
   ```

2. **Timelock**:
   ```rust
   // Atraso entre proposta e execução
   pub fn propose_admin(new_admin: Pubkey, execute_after: i64)
   pub fn execute_admin_transfer()
   ```

3. **Multisig**:
   ```rust
   // Requerer múltiplas assinaturas
   pub fn transfer_admin(signatures: Vec<Signature>)
   ```

## Arquivos Relacionados

- [network.rs](../state/network.doc.pt.md) - Conta de rede com campo admin
- [set_network_active.rs](./set_network_active.doc.pt.md) - Operação apenas admin
- [events.rs](../events.doc.pt.md) - Evento AdminTransferred
