# Início do trabalho no Codex

Leia integralmente, nesta ordem:

1. `AGENTS.md`
2. `docs/CODEX_AUDIT_2026-08-11.md`
3. `docs/CODEX_MASTER_SPEC.md`
4. `docs/CODEX_TEST_PLAN.md`
5. `docs/CODEX_RUNBOOK.md`
6. `docs/DECISIONS.md`
7. `docs/CODEX_IMPLEMENTATION_REPORT.md`
8. `docs/CODEX_SECURITY_REVIEW.md`

Estado atual: o modo `demo` funciona sem credenciais externas, com a empresa fictícia Ney Cabeleireiros e reservas salvas apenas no navegador. Não publique em produção.

Para validar localmente, use `APP_MODE=demo` e execute preflight, lint, typecheck e build. Antes de qualquer trabalho em Supabase, use um projeto de teste descartável; nunca exponha `service_role` ao frontend.

Administrador previsto para produção: `consultai.contato@gmail.com`. Recursos de voz não fazem parte do produto.
