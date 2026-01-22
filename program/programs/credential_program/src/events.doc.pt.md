# events.rs - Documentação de Definições de Eventos

## Visão Geral

O arquivo `events.rs` define todos os eventos que o programa de credenciais emite. Eventos em Solana/Anchor são como logs que podem ser indexados e consultados por serviços off-chain, permitindo rastreamento em tempo real de atividade on-chain.

## Por Que Eventos Importam

Eventos permitem:
1. **Indexação off-chain** - Construir bancos de dados pesquisáveis
2. **Notificações em tempo real** - Disparar webhooks/alertas
3. **Analytics** - Rastrear métricas de uso
4. **Trilhas de auditoria** - Compliance e debugging
5. **Atualizações de UI** - Refletir mudanças imediatamente

## Estrutura do Arquivo

```rust
use anchor_lang::prelude::*;

#[event]
pub struct NomeDoEvento {
    pub campo1: Tipo,
    pub campo2: Tipo,
}
```

## Conceitos de Rust Explicados

### 1. O Atributo `#[event]`

```rust
#[event]
pub struct NetworkInitialized {
    pub admin: Pubkey,
    pub name: String,
    pub timestamp: i64,
}
```

**O que faz**:
- Marca a struct como um evento Anchor
- Implementa `AnchorSerialize` e `AnchorDeserialize`
- Gera um discriminador único (8 bytes)
- Habilita uso com macro `emit!()`

**Discriminador gerado**:
```rust
// Primeiros 8 bytes de sha256("event:NetworkInitialized")
const DISCRIMINATOR: [u8; 8] = [0x12, 0x34, ...];
```

### 2. Campos de Evento

```rust
pub struct CredentialIssued {
    pub holder: Pubkey,         // Quem recebeu a credencial
    pub issuer: Pubkey,         // Quem emitiu
    pub credential_pda: Pubkey, // Endereço da conta de credencial
    pub credential_type: u8,    // Tipo como discriminante do enum
    pub expires_at: i64,        // Timestamp de expiração
    pub metadata_uri: String,   // Link para dados off-chain
    pub timestamp: i64,         // Quando aconteceu
}
```

**Princípios de design de campos**:
- Incluir todos os dados necessários para reconstruir estado
- Usar `Pubkey` para referências de conta
- Usar `u8` para valores de enum (economiza espaço)
- Sempre incluir `timestamp` para ordenação

### 3. Emitindo Eventos

```rust
emit!(CredentialIssued {
    holder: ctx.accounts.holder.key(),
    issuer: ctx.accounts.issuer.authority,
    credential_pda: ctx.accounts.credential.key(),
    credential_type: credential_type,
    expires_at: expiry_timestamp,
    metadata_uri: metadata_uri.clone(),
    timestamp: clock.unix_timestamp,
});
```

**A macro `emit!`**:
- Serializa o evento
- Escreve no log da transação
- Pode ser chamada múltiplas vezes por instrução

## Categorias de Eventos

### Eventos de Rede

#### NetworkInitialized
Emitido quando a rede de credenciais é criada pela primeira vez.

```rust
#[event]
pub struct NetworkInitialized {
    pub admin: Pubkey,              // Admin inicial
    pub name: String,               // Nome da rede
    pub credential_fee_lamports: u64, // Configuração de taxa
    pub timestamp: i64,             // Hora de criação
}
```

**Caso de uso**: Rastrear deploy da rede, configuração inicial.

#### NetworkStatusChanged
Emitido quando a rede é pausada/despausada.

```rust
#[event]
pub struct NetworkStatusChanged {
    pub admin: Pubkey,          // Quem mudou
    pub previous_status: bool,  // Estava ativa/pausada
    pub new_status: bool,       // Agora está ativa/pausada
    pub timestamp: i64,
}
```

**Caso de uso**: Alertar sobre pausa da rede, rastreamento de compliance.

#### AdminTransferred
Emitido quando o admin da rede muda.

```rust
#[event]
pub struct AdminTransferred {
    pub previous_admin: Pubkey,
    pub new_admin: Pubkey,
    pub timestamp: i64,
}
```

**Caso de uso**: Monitoramento de segurança, auditoria de controle de acesso.

### Eventos de Issuer

#### IssuerRegistered
Emitido quando um novo issuer entra na rede.

```rust
#[event]
pub struct IssuerRegistered {
    pub authority: Pubkey,  // Carteira do issuer
    pub name: String,       // Nome da organização
    pub uri: String,        // URI de metadados
    pub timestamp: i64,
}
```

**Caso de uso**: Construção de diretório, rastreamento de onboarding.

#### IssuerStatusChanged
Emitido quando issuer é ativado/desativado.

```rust
#[event]
pub struct IssuerStatusChanged {
    pub authority: Pubkey,      // Issuer afetado
    pub previous_status: bool,  // Estava ativo?
    pub new_status: bool,       // Agora está ativo?
    pub changed_by: Pubkey,     // Admin que mudou
    pub timestamp: i64,
}
```

**Caso de uso**: Alertas de compliance, monitoramento de issuers.

### Eventos de Credencial

#### CredentialIssued
Emitido quando uma nova credencial é criada.

```rust
#[event]
pub struct CredentialIssued {
    pub holder: Pubkey,
    pub issuer: Pubkey,
    pub credential_pda: Pubkey,
    pub credential_type: u8,
    pub expires_at: i64,
    pub metadata_uri: String,
    pub timestamp: i64,
}
```

**Caso de uso**: Notificações ao usuário, rastreamento de KYC.

#### CredentialVerified
Emitido quando a credencial é verificada.

```rust
#[event]
pub struct CredentialVerified {
    pub holder: Pubkey,
    pub credential_pda: Pubkey,
    pub is_valid: bool,         // Resultado da verificação
    pub reason: String,         // Por que inválida (se aplicável)
    pub timestamp: i64,
}
```

**Caso de uso**: Relatórios de compliance, estatísticas de verificação.

#### CredentialRevoked
Emitido quando a credencial é revogada.

```rust
#[event]
pub struct CredentialRevoked {
    pub holder: Pubkey,
    pub credential_pda: Pubkey,
    pub revoked_by: Pubkey,     // Issuer ou admin
    pub reason: String,         // Motivo da revogação
    pub timestamp: i64,
}
```

**Caso de uso**: Alertas de compliance, notificações ao holder.

#### CredentialRefreshed
Emitido quando a expiração da credencial é estendida.

```rust
#[event]
pub struct CredentialRefreshed {
    pub holder: Pubkey,
    pub credential_pda: Pubkey,
    pub refreshed_by: Pubkey,
    pub previous_expiry: i64,
    pub new_expiry: i64,
    pub timestamp: i64,
}
```

**Caso de uso**: Rastreamento de renovação, monitoramento de expiração.

#### CredentialStatusChanged
Emitido em qualquer mudança de status.

```rust
#[event]
pub struct CredentialStatusChanged {
    pub holder: Pubkey,
    pub credential_pda: Pubkey,
    pub previous_status: u8,    // 0=Ativo, 1=Expirado, 2=Revogado, 3=Suspenso
    pub new_status: u8,
    pub timestamp: i64,
}
```

**Caso de uso**: Rastreamento de máquina de estados, logs de auditoria.

#### CredentialClosed
Emitido quando a conta de credencial é fechada.

```rust
#[event]
pub struct CredentialClosed {
    pub holder: Pubkey,
    pub credential_pda: Pubkey,
    pub rent_reclaimed: u64,    // SOL retornado
    pub closed_by: Pubkey,
    pub timestamp: i64,
}
```

**Caso de uso**: Rastreamento de limpeza, contabilidade de rent.

### Eventos de Transferência

#### TransferVerification
Emitido durante execução do Transfer Hook.

```rust
#[event]
pub struct TransferVerification {
    pub from: Pubkey,
    pub to: Pubkey,
    pub mint: Pubkey,
    pub amount: u64,
    pub allowed: bool,
    pub reason: String,
    pub timestamp: i64,
}
```

**Caso de uso**: Monitoramento de transferências, enforcement de compliance.

## Consumindo Eventos

### Usando Anchor (TypeScript)

```typescript
// Inscrever em eventos
const listener = program.addEventListener("CredentialIssued", (event, slot) => {
    console.log("Nova credencial emitida!");
    console.log("Holder:", event.holder.toString());
    console.log("Tipo:", event.credentialType);
    console.log("Slot:", slot);
});

// Depois, remover listener
program.removeEventListener(listener);
```

### Parseando de Logs de Transação

```typescript
import { BorshCoder, EventParser } from "@coral-xyz/anchor";

const coder = new BorshCoder(idl);
const eventParser = new EventParser(program.programId, coder);

// Parsear eventos da transação
const events = eventParser.parseLogs(transaction.meta.logMessages);
for (const event of events) {
    console.log("Nome do evento:", event.name);
    console.log("Dados do evento:", event.data);
}
```

### Construindo um Indexador

```typescript
// Pseudo-código para indexador
async function indexEvents(connection: Connection) {
    const signatures = await connection.getSignaturesForAddress(programId);

    for (const sig of signatures) {
        const tx = await connection.getTransaction(sig.signature);
        const events = parseEvents(tx.meta.logMessages);

        for (const event of events) {
            await database.insert({
                signature: sig.signature,
                eventName: event.name,
                data: event.data,
                slot: tx.slot,
                timestamp: tx.blockTime,
            });
        }
    }
}
```

## Boas Práticas

### 1. Incluir Todos os Dados Relevantes

```rust
// Bom - informação completa
emit!(CredentialRevoked {
    holder: credential.holder,
    credential_pda: credential.key(),
    revoked_by: authority.key(),
    reason: reason.clone(),
    timestamp: clock.unix_timestamp,
});

// Ruim - faltando contexto
emit!(CredentialRevoked {
    credential_pda: credential.key(),
});
```

### 2. Usar Campo Timestamp Consistente

```rust
// Sempre incluir timestamp como último campo
pub timestamp: i64,
```

### 3. Documentar Propósitos dos Eventos

```rust
/// Evento emitido quando uma credencial é verificada
/// Usado por indexadores para rastrear atividade de verificação
#[event]
pub struct CredentialVerified { ... }
```

### 4. Manter Eventos Pequenos

Eventos grandes custam mais unidades de computação. Evite incluir strings grandes desnecessariamente.

## Arquivos Relacionados

- [lib.rs](./lib.doc.pt.md) - Instruções que emitem eventos
- [error/mod.rs](./error/mod.doc.pt.md) - Erros relacionados a eventos
- [instructions/](./instructions/) - Locais de emissão de eventos
