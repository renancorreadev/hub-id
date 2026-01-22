# GitHub Secrets - Configuração (CREDENCIALID)

Configure esses secrets no repositório GitHub:
**Settings → Secrets and variables → Actions → New repository secret**

## Smart Contract (Devnet Deploy)

| Secret | Descrição | Como obter |
|--------|-----------|------------|
| `DEPLOYER_KEYPAIR` | Keypair JSON do deployer | `cat ~/.config/solana/id.json` |

> ⚠️ Use a mesma keypair que já tem o Program ID `FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt` registrado

## VPS Deploy (SSH)

| Secret | Descrição | Exemplo |
|--------|-----------|---------|
| `VPS_HOST` | IP ou hostname da VPS | `192.168.1.100` |
| `VPS_USER` | Usuário SSH | `root` ou `deploy` |
| `VPS_SSH_KEY` | Chave privada SSH | Conteúdo de `~/.ssh/id_rsa` |
| `VPS_PROJECT_PATH` | Caminho do projeto na VPS | `/home/deploy/credential-id` |

## Estrutura na VPS

```bash
# Clone o repositório na VPS
cd /home/deploy
git clone git@github.com:seu-usuario/credential-id.git
cd credential-id

# Primeira vez: build manual
docker compose up -d --build
```

## Portas dos Serviços

| Serviço | Porta |
|---------|-------|
| KYC API | 3006 |
| Demo App | 3002 |
| HTTPS Proxy | 8443 |
