# set_network_active.rs - Documentação de Status da Rede

## Visão Geral

A instrução `set_network_active` permite que o admin da rede pause ou despause toda a rede de credenciais. Este é um mecanismo crítico de segurança (circuit breaker) para emergências.

## Estrutura de Accounts

```rust
#[derive(Accounts)]
pub struct SetNetworkActive<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        mut,
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
        constraint = network.admin == admin.key() @ CredentialError::UnauthorizedAdmin,
    )]
    pub network: Account<'info, CredentialNetwork>,
}
```

## Função Handler

```rust
pub fn set_network_active(ctx: Context<SetNetworkActive>, is_active: bool) -> Result<()> {
    let network = &mut ctx.accounts.network;

    require!(
        network.is_active != is_active,
        CredentialError::NetworkAlreadyInState
    );

    let previous_status = network.is_active;
    network.is_active = is_active;

    let clock = Clock::get()?;

    emit!(NetworkStatusChanged {
        admin: ctx.accounts.admin.key(),
        previous_status,
        new_status: is_active,
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Network status changed: {} -> {}",
        previous_status,
        is_active
    );

    Ok(())
}
```

### Operações Chave

#### Verificação de Idempotência
```rust
require!(
    network.is_active != is_active,
    CredentialError::NetworkAlreadyInState
);
```

Previne transações redundantes e garante mudanças de estado claras.

#### Toggle de Status
```rust
network.is_active = is_active;
```

Simples atribuição booleana.

## Uso no Cliente (TypeScript)

```typescript
// Derivar PDA da rede
const [networkPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential_network")],
    program.programId
);

// Pausar rede
await program.methods
    .setNetworkActive(false)
    .accounts({
        admin: adminWallet.publicKey,
        network: networkPda,
    })
    .rpc();

// Despausar rede
await program.methods
    .setNetworkActive(true)
    .accounts({
        admin: adminWallet.publicKey,
        network: networkPda,
    })
    .rpc();
```

## Efeito em Outras Instruções

Quando a rede está pausada (`is_active = false`):

| Instrução | Bloqueada? | Motivo |
|-----------|------------|--------|
| `initialize_network` | ✅ Sim | Rede já existe |
| `register_issuer` | ✅ Sim | Verificação de constraint |
| `issue_credential` | ✅ Sim | Verificação de constraint |
| `verify_credential` | ❌ Não | Sem verificação de rede |
| `revoke_credential` | ❌ Não | Sem verificação de rede ativa |
| `refresh_credential` | ❌ Não | Sem referência de rede |
| `transfer_admin` | ❌ Não | Admin deve funcionar |
| `set_network_active` | ❌ Não | Admin deve despausar |
| `set_issuer_active` | ❌ Não | Admin deve funcionar |
| `close_credential` | ❌ Não | Limpeza deve funcionar |

**Princípio de design**: Operações de admin e limpeza sempre funcionam.

## Fluxo de Pausa

```
Operação Normal
┌─────────────────┐
│  is_active=true │
│                 │
│ ✅ register_issuer
│ ✅ issue_credential
│ ✅ Todas operações
└────────┬────────┘
         │
         │ Admin pausa
         ▼
Estado Pausado
┌─────────────────┐
│ is_active=false │
│                 │
│ ❌ register_issuer
│ ❌ issue_credential
│ ✅ verify, revoke
│ ✅ operações admin
└────────┬────────┘
         │
         │ Admin despausa
         ▼
Operação Normal
```

## Quando Pausar

| Cenário | Ação | Duração |
|---------|------|---------|
| Brecha de segurança | Pausar imediatamente | Até resolver |
| Bug no smart contract | Pausar + investigar | Até deploy do fix |
| Upgrade de rede | Pausar durante migração | Minutos a horas |
| Solicitação regulatória | Pausar | Conforme exigido |
| Ataque DDoS | Pausar | Até mitigar |

## Checklist de Resposta a Emergência

```
1. ⚠️  Detectar problema (monitoramento, alertas, relatos de usuário)
2. 🛑 Pausar rede imediatamente
3. 📣 Notificar stakeholders
4. 🔍 Investigar causa raiz
5. 🔧 Desenvolver correção
6. 🧪 Testar correção na devnet
7. 🚀 Fazer deploy da correção
8. ✅ Despausar rede
9. 📊 Análise post-mortem
```

## Considerações de Segurança

1. **Apenas admin**: Apenas admin pode alternar
2. **Sem atraso**: Efeito imediato (considere timelock para despausar)
3. **Emissão de evento**: Trilha de auditoria completa
4. **Idempotência**: Previne double-toggle acidental

## Erros Comuns

| Erro | Causa | Solução |
|------|-------|---------|
| `UnauthorizedAdmin` | Não é admin | Use carteira admin |
| `NetworkAlreadyInState` | Já pausada/despausada | Verifique estado atual primeiro |

## Integração de Monitoramento

```typescript
// Inscrever em mudanças de status
program.addEventListener("NetworkStatusChanged", (event) => {
    if (!event.newStatus) {
        // Rede pausada!
        sendAlert("URGENTE: Rede pausada por " + event.admin);
        updateStatusPage("pausada");
    } else {
        sendAlert("Rede retomada por " + event.admin);
        updateStatusPage("ativa");
    }
});
```

## Arquivos Relacionados

- [network.rs](../state/network.doc.pt.md) - Conta de rede com campo is_active
- [register_issuer.rs](./register_issuer.doc.pt.md) - Bloqueada quando pausada
- [issue_credential.rs](./issue_credential.doc.pt.md) - Bloqueada quando pausada
- [events.rs](../events.doc.pt.md) - Evento NetworkStatusChanged
