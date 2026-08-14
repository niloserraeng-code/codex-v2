# Consult Agenda Fácil — Codex Ready

Micro-SaaS de agendamento da **Consult AI**, preparado para comparação e evolução com Codex.

> **Estado:** pacote de preflight/homologação. Não considerar pronto para produção até o Codex concluir o ciclo de build, testes, banco descartável e E2E.

## Escopo do MVP
- agendamento sem conta do cliente;
- um ou mais serviços;
- profissional específico ou qualquer disponível;
- consulta/remarcação/cancelamento por token;
- WhatsApp via `wa.me`;
- painel administrativo;
- clientes leves + CSV/VCF;
- mídia;
- dashboards;
- Supabase/RLS em production;
- MCP autenticado para IA.

## Decisões atuais
- administrador inicial: `consultai.contato@gmail.com`;
- comando de voz removido;
- GPT Maker fora do núcleo;
- Google Calendar OAuth ainda não é integração ativa;
- WhatsApp Cloud API fica para fase posterior;
- desenvolvimento em branch/PR, sem publicar no primeiro ciclo.

## Comece pelo Codex
Leia:
1. `AGENTS.md`
2. `docs/CODEX_AUDIT_2026-08-11.md`
3. `docs/CODEX_MASTER_SPEC.md`
4. `docs/CODEX_TEST_PLAN.md`
5. `CODEX_MASTER_PROMPT.txt`

Depois rode:

```bash
npm run preflight
```

O primeiro objetivo do Codex é fazer:

```bash
npm install
npm run dev
```

funcionar em **modo demo sem credenciais externas**.

## Scripts atuais

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm run preflight
npm run check
```

A suíte unitária/E2E deve ser adicionada no primeiro ciclo Codex, conforme o plano de testes.

## Ambientes
Copie `.env.example` somente quando necessário. **Nunca commite `.env` real.**

```text
APP_MODE=demo        # padrão local desejado
APP_MODE=test        # fixtures/ambiente efêmero
APP_MODE=production  # Supabase/Auth/RLS
```

A base recebida ainda não implementa completamente o adapter demo; isso é a primeira entrega do Codex.

## Segurança
A migration `20260811000000_codex_preflight_hardening.sql` adiciona correções preparatórias, incluindo:
- e-mail correto do platform admin;
- RPC de cliente administrativo;
- RPC de mudança de status;
- RPC transacional de remarcação administrativa;
- retirada de leitura anônima direta de bloqueios;
- criação/configuração do bucket `media`;
- campo de timezone e campos preparatórios de consentimento.

Antes de aplicar em banco real, rode todas as migrations em um projeto Supabase de teste/resetável.

## Rodapé institucional
**Desenvolvido pela Consult AI — Inteligência artificial feita por pessoas para pessoas.**
