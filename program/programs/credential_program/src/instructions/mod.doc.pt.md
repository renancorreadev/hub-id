# instructions/mod.rs - Documentação do Ponto de Entrada do Módulo de Instruções

## Visão Geral

O arquivo `mod.rs` no diretório `instructions` organiza todos os handlers de instrução. Cada instrução é uma função pública que pode ser chamada via uma transação.

## Estrutura do Arquivo

```rust
pub mod initialize_network;
pub mod register_issuer;
pub mod issue_credential;
pub mod verify_credential;
pub mod revoke_credential;
pub mod refresh_credential;
pub mod transfer_admin;
pub mod set_network_active;
pub mod set_issuer_active;
pub mod close_credential;

pub use initialize_network::*;
pub use register_issuer::*;
// ... etc
```

## Visão Geral das Instruções

| Instrução | Propósito | Quem Pode Chamar |
|-----------|-----------|------------------|
| `initialize_network` | Criar singleton da rede | Qualquer um (uma vez) |
| `register_issuer` | Adicionar novo provedor KYC | Apenas Admin |
| `issue_credential` | Criar credencial para usuário | Apenas Issuer |
| `verify_credential` | Verificar validade da credencial | Qualquer um |
| `revoke_credential` | Revogar uma credencial | Issuer ou Admin |
| `refresh_credential` | Estender expiração da credencial | Issuer Original |
| `transfer_admin` | Mudar admin da rede | Admin Atual |
| `set_network_active` | Pausar/despausar rede | Apenas Admin |
| `set_issuer_active` | Habilitar/desabilitar issuer | Apenas Admin |
| `close_credential` | Fechar conta de credencial | Holder ou Admin |

## Diagrama de Fluxo de Instruções

```
                    ┌─────────────────────┐
                    │ initialize_network  │ (uma vez)
                    └──────────┬──────────┘
                               │
                    ┌──────────▼──────────┐
                    │   register_issuer   │ (admin)
                    └──────────┬──────────┘
                               │
┌──────────────────────────────┼──────────────────────────────┐
│                              │                              │
│ ┌──────────────────┐   ┌─────▼─────┐   ┌──────────────────┐ │
│ │ transfer_admin   │   │  issuer   │   │ set_network_active│ │
│ │ (rotação chave)  │   │  (ativo)  │   │ (pausar/despausar)│ │
│ └──────────────────┘   └─────┬─────┘   └──────────────────┘ │
│                              │                              │
│                    ┌─────────▼─────────┐                    │
│                    │ issue_credential  │                    │
│                    └─────────┬─────────┘                    │
│                              │                              │
│         ┌────────────────────┼────────────────────┐         │
│         │                    │                    │         │
│   ┌─────▼─────┐       ┌──────▼──────┐      ┌─────▼─────┐   │
│   │  verify   │       │  refresh    │      │  revoke   │   │
│   │credential │       │ credential  │      │credential │   │
│   └───────────┘       └─────────────┘      └─────┬─────┘   │
│                                                   │         │
│                                          ┌───────▼───────┐  │
│                                          │close_credential│ │
│                                          └───────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Padrões Comuns

### 1. Struct de Accounts + Função Handler

Cada arquivo de instrução contém:

```rust
// Struct de accounts - define contas necessárias
#[derive(Accounts)]
pub struct MinhaInstrucao<'info> {
    #[account(mut)]
    pub signer: Signer<'info>,
    // ... outras contas
}

// Função handler - contém a lógica
pub fn minha_instrucao(ctx: Context<MinhaInstrucao>, args: Args) -> Result<()> {
    // lógica da instrução
    Ok(())
}
```

### 2. Padrão de Acesso ao Context

```rust
pub fn handler(ctx: Context<MyContext>) -> Result<()> {
    // Acessar contas
    let account = &mut ctx.accounts.my_account;

    // Acessar bumps (para PDAs criados nesta instrução)
    let bump = ctx.bumps.my_pda;

    // Acessar program ID
    let program_id = ctx.program_id;

    Ok(())
}
```

### 3. Padrão de Tratamento de Erros

```rust
// Usando macro require!
require!(condicao, CredentialError::AlgumErro);

// Usando match
let value = match input {
    0 => SomeEnum::Variante1,
    _ => return Err(CredentialError::InputInvalido.into()),
};
```

## Arquivos Relacionados

- [initialize_network.rs](./initialize_network.doc.pt.md)
- [register_issuer.rs](./register_issuer.doc.pt.md)
- [issue_credential.rs](./issue_credential.doc.pt.md)
- [verify_credential.rs](./verify_credential.doc.pt.md)
- [revoke_credential.rs](./revoke_credential.doc.pt.md)
- [refresh_credential.rs](./refresh_credential.doc.pt.md)
- [transfer_admin.rs](./transfer_admin.doc.pt.md)
- [set_network_active.rs](./set_network_active.doc.pt.md)
- [set_issuer_active.rs](./set_issuer_active.doc.pt.md)
- [close_credential.rs](./close_credential.doc.pt.md)
