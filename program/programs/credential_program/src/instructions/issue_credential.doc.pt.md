# issue_credential.rs - Documentação de Emissão de Credencial

## Visão Geral

A instrução `issue_credential` cria uma nova conta UserCredential para um holder. Esta é a funcionalidade principal - após verificação KYC off-chain, um issuer chama isso para criar a credencial on-chain.

## Estrutura de Accounts

```rust
#[derive(Accounts)]
pub struct IssueCredential<'info> {
    #[account(mut)]
    pub issuer_authority: Signer<'info>,

    #[account(
        mut,
        seeds = [CredentialNetwork::SEED],
        bump = network.bump,
        constraint = network.is_active @ CredentialError::NetworkNotActive,
    )]
    pub network: Account<'info, CredentialNetwork>,

    #[account(
        mut,
        seeds = [CredentialIssuer::SEED, issuer_authority.key().as_ref()],
        bump = issuer.bump,
        constraint = issuer.is_active @ CredentialError::IssuerNotActive,
        constraint = issuer.authority == issuer_authority.key() @ CredentialError::UnauthorizedIssuer,
    )]
    pub issuer: Account<'info, CredentialIssuer>,

    /// CHECK: This is the credential holder's wallet
    pub holder: UncheckedAccount<'info>,

    #[account(
        init,
        payer = issuer_authority,
        space = 8 + UserCredential::INIT_SPACE,
        seeds = [UserCredential::SEED, holder.key().as_ref()],
        bump,
    )]
    pub credential: Account<'info, UserCredential>,

    pub system_program: Program<'info, System>,
}
```

## Conceitos de Rust Explicados

### 1. Padrão de Verificação Dupla

```rust
#[account(
    constraint = issuer.is_active @ CredentialError::IssuerNotActive,
    constraint = issuer.authority == issuer_authority.key() @ CredentialError::UnauthorizedIssuer,
)]
pub issuer: Account<'info, CredentialIssuer>,
```

Duas verificações:
1. **Conta do issuer está ativa** - não desativada pelo admin
2. **Assinante corresponde à authority** - assinante é dono da conta de issuer

### 2. Statement Match para Conversão de Tipo

```rust
let cred_type = match credential_type {
    0 => CredentialType::KycBasic,
    1 => CredentialType::KycFull,
    2 => CredentialType::AccreditedInvestor,
    3 => CredentialType::QualifiedPurchaser,
    4 => CredentialType::BrazilianCpf,
    5 => CredentialType::BrazilianCnpj,
    _ => return Err(CredentialError::InvalidCredentialType.into()),
};
```

**Exaustividade do match**: O wildcard `_` captura valores não tratados.

**Conversão de erro**: `.into()` converte `CredentialError` para `Error`.

### 3. Validação de Capacidade

```rust
match cred_type {
    CredentialType::KycBasic | CredentialType::KycFull |
    CredentialType::BrazilianCpf | CredentialType::BrazilianCnpj => {
        require!(ctx.accounts.issuer.can_issue_kyc, CredentialError::IssuerCannotIssueType);
    },
    CredentialType::AccreditedInvestor | CredentialType::QualifiedPurchaser => {
        require!(ctx.accounts.issuer.can_issue_accredited, CredentialError::IssuerCannotIssueType);
    },
}
```

**Pattern matching com `|`**: Múltiplas variantes podem corresponder ao mesmo braço.

## Função Handler

```rust
pub fn issue_credential(
    ctx: Context<IssueCredential>,
    credential_type: u8,
    expiry_timestamp: i64,
    metadata_uri: String,
) -> Result<()> {
    require!(metadata_uri.len() <= 200, CredentialError::UriTooLong);

    let clock = Clock::get()?;

    // Validar expiração
    require!(
        expiry_timestamp == 0 || expiry_timestamp > clock.unix_timestamp,
        CredentialError::InvalidExpiry
    );

    // Converter e validar tipo de credencial
    let cred_type = match credential_type { ... };

    // Validar capacidades do issuer
    match cred_type { ... }

    // Definir campos da credencial
    let credential = &mut ctx.accounts.credential;
    credential.holder = ctx.accounts.holder.key();
    credential.issuer = ctx.accounts.issuer_authority.key();
    credential.credential_type = cred_type;
    credential.status = CredentialStatus::Active;
    credential.issued_at = clock.unix_timestamp;
    credential.expires_at = expiry_timestamp;
    credential.last_verified_at = clock.unix_timestamp;
    credential.metadata_uri = metadata_uri.clone();
    credential.revocation_reason = String::new();
    credential.version = 1;
    credential.bump = ctx.bumps.credential;

    // Atualizar estatísticas
    let issuer = &mut ctx.accounts.issuer;
    let network = &mut ctx.accounts.network;
    issuer.credentials_issued += 1;
    issuer.active_credentials += 1;
    network.total_credentials_issued += 1;
    network.active_credentials += 1;

    emit!(CredentialIssued { ... });

    Ok(())
}
```

### Operações Chave

#### Validação de Expiração
```rust
require!(
    expiry_timestamp == 0 || expiry_timestamp > clock.unix_timestamp,
    CredentialError::InvalidExpiry
);
```
- `0` significa nunca expira
- Caso contrário deve estar no futuro

#### Criação de String Vazia
```rust
credential.revocation_reason = String::new();
```
`String::new()` cria uma string vazia.

#### Atualizações de Estatísticas
```rust
issuer.credentials_issued += 1;
issuer.active_credentials += 1;
network.total_credentials_issued += 1;
network.active_credentials += 1;
```
Estatísticas do issuer e da rede são atualizadas atomicamente.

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

const [credentialPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("credential"), holderPubkey.toBuffer()],
    program.programId
);

// Emitir credencial
await program.methods
    .issueCredential(
        0,                                    // KycBasic
        new BN(Math.floor(Date.now()/1000) + 31536000), // 1 ano de expiração
        "ipfs://QmXyz..."                     // URI de metadados
    )
    .accounts({
        issuerAuthority: issuerWallet.publicKey,
        network: networkPda,
        issuer: issuerPda,
        holder: holderPubkey,
        credential: credentialPda,
        systemProgram: SystemProgram.programId,
    })
    .rpc();
```

## Tipos de Credencial

| Valor | Tipo | Descrição |
|-------|------|-----------|
| 0 | KycBasic | Verificação básica de identidade |
| 1 | KycFull | KYC completo com endereço + fonte de fundos |
| 2 | AccreditedInvestor | Status de investidor acreditado SEC |
| 3 | QualifiedPurchaser | Limite de investimento mais alto |
| 4 | BrazilianCpf | CPF brasileiro verificado |
| 5 | BrazilianCnpj | CNPJ brasileiro verificado |

## Fluxo de Emissão

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Off-chain  │     │    Backend   │     │   On-chain   │
│ Processo KYC │────>│   do Issuer  │────>│  Credencial  │
└──────────────┘     └──────────────┘     └──────────────┘
     │                      │                    │
     │ Usuário fornece      │ Chama              │ PDA criado
     │ documentos           │ issue_credential   │ com status=Active
     │                      │                    │
```

## Considerações de Segurança

1. **Verificação rede ativa**: Previne emissão quando pausada
2. **Verificação issuer ativo**: Issuers desativados não podem emitir
3. **Verificação de authority**: Apenas dono do issuer pode chamar
4. **Validação de capacidade**: Issuer deve ter permissão para o tipo
5. **Validação de expiração**: Não pode definir datas passadas
6. **Uma credencial por holder**: PDA garante unicidade

## Erros Comuns

| Erro | Causa | Solução |
|------|-------|---------|
| `NetworkNotActive` | Rede está pausada | Aguarde despausar |
| `IssuerNotActive` | Issuer está desativado | Contate admin |
| `UnauthorizedIssuer` | Assinante errado | Use authority correta |
| `IssuerCannotIssueType` | Issuer sem capacidade | Solicite permissão |
| `InvalidCredentialType` | Valor de tipo inválido | Use 0-5 |
| `InvalidExpiry` | Expiração no passado | Use timestamp futuro ou 0 |
| `UriTooLong` | URI > 200 chars | Use URI mais curta |
| `AccountAlreadyInUse` | Holder já tem credencial | Revogue primeiro ou atualize |

## Arquivos Relacionados

- [credential.rs](../state/credential.doc.pt.md) - Estrutura da conta de credencial
- [verify_credential.rs](./verify_credential.doc.pt.md) - Verificar credenciais
- [revoke_credential.rs](./revoke_credential.doc.pt.md) - Revogar credenciais
- [refresh_credential.rs](./refresh_credential.doc.pt.md) - Estender expiração
