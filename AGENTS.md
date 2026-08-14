# AGENTS.md — Consult Agenda Fácil / Codex

## Missão
Evoluir o **Consult Agenda Fácil**, da Consult AI, como um micro-SaaS de agendamento simples, seguro, mobile-first e replicável. O cliente final agenda **sem criar conta**; a equipe administra agenda, serviços, profissionais, horários, bloqueios, clientes leves e integrações.

Administrador inicial correto da plataforma: **consultai.contato@gmail.com**.

## Regra de ouro
Facilidade de demonstração e segurança de produção são objetivos diferentes. **Nunca enfraqueça a produção para facilitar testes.** Crie modos explícitos.

## Modos obrigatórios
- `demo`: padrão local; sem credenciais externas; dados fictícios; painel de demonstração sem senha real; reset fácil; nunca toca produção.
- `test`: fixtures determinísticas e banco/adapter efêmero; sem rede externa obrigatória.
- `production`: Supabase/PostgreSQL; autenticação obrigatória no painel; RLS; RPCs transacionais; variáveis de ambiente validadas; nenhuma chave privilegiada no browser.

A primeira entrega do Codex deve fazer `npm install && npm run dev` funcionar em `demo` sem pedir Supabase, domínio, WhatsApp API ou Google OAuth.

## O que já existe
- React + TypeScript + TanStack Start + Tailwind.
- Supabase Auth/Postgres/RLS.
- Página pública por slug.
- Agendamento simples e múltiplo.
- Disponibilidade via RPC.
- Remarcação/cancelamento por token.
- Painel administrativo.
- Cadastro leve/importação CSV/VCF de clientes.
- Upload de mídia em Supabase Storage.
- Google Calendar em modo de preparação (OAuth ainda não ativo).
- WhatsApp via `wa.me`.
- MCP com ferramentas autenticadas.
- Dashboards preliminares de operação, integrações e plataforma adicionados no preflight.

## Decisões de produto não negociáveis no MVP
1. Sem cadastro obrigatório do cliente.
2. Sem fila de espera no núcleo inicial.
3. Sem chatbot no núcleo.
4. Sem GPT Maker no núcleo.
5. **Sem comando de voz dentro do aplicativo.** Não reintroduzir `SpeechRecognition`, microfone ou parser de voz sem nova decisão explícita.
6. WhatsApp fase 1 = `wa.me` com texto preenchido; não chamar isso de envio automático.
7. Marketing sempre opcional e desmarcado.
8. Interface em português do Brasil, letras grandes, controles confortáveis e foco visível.
9. Marca do estabelecimento é principal na página pública; Consult AI aparece discretamente no rodapé.
10. Não publicar em produção sem checklist de homologação.

## Fluxo público obrigatório
1. Estabelecimento.
2. Serviço(s).
3. Profissional específico ou “qualquer disponível”.
4. Data.
5. Horário realmente disponível.
6. Nome + WhatsApp; e-mail opcional.
7. Termos/Pacto e ciência do Aviso de Privacidade.
8. Marketing facultativo.
9. Confirmação.
10. Código + token/link de gestão.
11. WhatsApp, calendário e demais ações auxiliares.

## Invariantes da agenda
- Um horário nunca pode ser confirmado apenas porque o frontend acredita que está livre.
- Criação e remarcação devem revalidar no backend imediatamente antes do commit.
- Proteção contra corrida/dupla reserva deve existir no banco (lock/constraint/transação).
- “Qualquer profissional” não significa `professionals[0]`: o backend deve tentar profissionais habilitados e reservar um realmente livre dentro da transação.
- Regras de disponibilidade e de reserva devem compartilhar a mesma lógica ou um núcleo comum.
- Considerar: timezone da empresa, jornada, almoço, serviço, buffers, profissional-serviço, bloqueios, reservas ativas, passado e antecedência mínima/máxima.
- Estados que bloqueiam agenda devem ser definidos uma única vez. No MVP: `pending`/`confirmed` bloqueiam; `cancelled`/`completed`/`no_show` não bloqueiam, salvo decisão documentada.
- Múltiplos serviços devem respeitar buffers e ordem no backend; não confiar em offsets calculados só pelo navegador.

## Timezone
O código herdado possui usos de `America/Sao_Paulo`. A empresa agora possui campo `timezone`, mas o Codex deve eliminar hardcodes do domínio e usar o timezone da empresa em disponibilidade, reserva, remarcação, painel e formatação. Valor inicial permitido: `America/Sao_Paulo`.

## Segurança e RLS
- Toda entidade operacional multiempresa deve ter escopo de `business_id` direto ou verificável por relacionamento.
- Não expor `service_role` no frontend, em MCP cliente ou em documentação pública.
- Funções `SECURITY DEFINER`: `search_path` fixo, validação de argumentos, autorização explícita quando administrativas.
- Operações administrativas críticas devem usar RPCs autorizadas; evitar `SELECT → conferir → UPDATE` no browser.
- Dados públicos devem ser mínimos. Não exponha razões de bloqueio, dados de clientes ou campos internos por policies públicas genéricas.
- Tokens públicos precisam ser imprevisíveis; preferir armazenar hash quando a migração for feita com compatibilidade.
- Rate limit/CAPTCHA só quando o risco justificar; não bloquear demo/test por dependências externas.
- Não guardar senha em código, seed, README ou prompt.

## Privacidade e ética
- Minimização: nome + WhatsApp para reserva; e-mail opcional; CPF fora do MVP.
- Consentimentos separados: política/pacto, privacidade e marketing.
- Registrar versão/data dos documentos aceitos na reserva.
- Não transformar uso do WhatsApp operacional em autorização de marketing.
- Importação de clientes não deve marcar marketing como aceito.
- Dados demo devem ser identificados como fictícios.
- Não usar fotos reais sem autorização.
- Termos e Aviso de Privacidade são modelos técnicos e devem informar necessidade de revisão profissional antes da produção.

## MCP / IA
O MCP é uma interface de IA do produto e deve permanecer **autenticado**.
- Não editar rotas auto-geradas do MCP manualmente se forem regeneradas pela biblioteca.
- Corrigir ferramentas na origem em `src/lib/mcp/`.
- Ferramentas de leitura devem retornar apenas dados do tenant autorizado.
- Ferramentas destrutivas devem usar RPC administrativa segura e registrar evento/auditoria.
- Começar por leitura; escrita deve ser mínima e explícita.
- Não reintroduzir voz no frontend só porque o ChatGPT/Codex pode aceitar voz externamente.

## Dashboards
Manter três níveis:
1. **Visão geral do estabelecimento**: hoje, confirmados, concluídos, cancelamentos, receita concluída e volume recente.
2. **Integrações**: Google Calendar, WhatsApp, MCP/IA e Supabase, distinguindo “operacional”, “preparado” e “não implementado”. Nunca mostrar status falso.
3. **Plataforma Consult AI** (platform_admin): empresas, volume, integrações e alertas.

Dashboards devem ser leves; não transformar o MVP em BI/ERP.

## Integrações
- Google Calendar: OAuth e tokens somente no servidor. O scaffold atual não é sincronização real.
- WhatsApp: `wa.me` agora; Cloud API oficial depois.
- Google Meet: somente após Calendar/OAuth.
- n8n/Make: opcionais e desacoplados do núcleo.
- Não declarar conexão ativa sem health check real.

## Mídia
- Logomarca, fotos e vídeos podem ser carregados com validação de tipo/tamanho.
- Permitir futuramente links externos (YouTube/Instagram) sem scraping.
- Não armazenar vídeo grande desnecessariamente se um link de streaming resolver.
- Alt text e acessibilidade devem ser considerados.

## Código
- TypeScript estrito sempre que possível.
- Componentes pequenos e coesos.
- Regras críticas fora da UI.
- Evitar `any`; quando inevitável, documentar.
- Não trocar stack por gosto. Se houver reescrita relevante, documentar em `docs/DECISIONS.md`.
- Não editar `src/routeTree.gen.ts` manualmente.
- Tipos Supabase devem ser regenerados após migrações; edição manual só como ponte temporária e deve ser substituída pela geração oficial.

## Testes obrigatórios
Antes de chamar uma tarefa de concluída, executar quando disponíveis:
- `npm run preflight`
- `npm run lint`
- `npm run typecheck`
- unitários
- integração
- E2E
- `npm run build`

Cobertura funcional mínima:
1. demo sobe sem credenciais;
2. produção exige configuração/auth;
3. estabelecimento inexistente;
4. serviço inativo;
5. agenda válida;
6. almoço;
7. bloqueio;
8. serviço 60 min;
9. buffers;
10. profissional-serviço;
11. “qualquer disponível” com primeiro profissional ocupado;
12. corrida de dupla reserva;
13. remarcação revalida;
14. cancelamento libera horário;
15. token inválido;
16. múltiplos serviços;
17. consentimentos;
18. marketing default false;
19. importação CSV/VCF;
20. duplicidade de cliente;
21. tenant A não acessa tenant B;
22. MCP não autenticado falha;
23. MCP leitura respeita tenant;
24. MCP cancelamento respeita tenant;
25. dashboards não vazam dados;
26. mobile 360px, tablet e desktop;
27. `wa.me` correto.

## Ciclo de trabalho do Codex
1. Leia `AGENTS.md`, `README.md`, `docs/CODEX_MASTER_SPEC.md`, `docs/CODEX_AUDIT_2026-08-11.md` e `docs/CODEX_TEST_PLAN.md`.
2. Rode `npm run preflight` antes de editar.
3. Faça diagnóstico curto e priorize P0/P1.
4. Implemente uma mudança coerente.
5. Rode testes direcionados.
6. Rode a suíte ampla e build.
7. Revise diff por segurança, privacidade, UX e multiempresa.
8. Atualize documentação quando mudar comportamento.
9. Não force-push nem reescreva histórico publicado.
10. Não publique em produção sem autorização explícita.

## Definition of Done
Uma entrega só está concluída quando:
- fluxo principal funciona;
- testes relevantes foram executados e registrados;
- nenhuma falha P0/P1 conhecida ficou silenciosa;
- build passa;
- não há segredo no diff;
- riscos residuais estão escritos;
- não foi alegado como “testado” algo não executado.

## Compatibilidade Lovable/GitHub
Este código nasceu no Lovable e pode continuar conectado. Preserve histórico já publicado: não fazer force push, rebase destrutivo, amend/squash de commits compartilhados sem necessidade. Trabalhe em branch/PR para comparação Codex × Lovable.
