# Arquitetura

## Frontend

- React 18
- TypeScript
- Vite
- Material UI
- ECharts
- ESLint + Prettier + Vitest

## Backend

- Java 21
- Spring Boot 4.2.1 (`spring-boot-starter-webmvc`, não o starter `web` legado)
- Spring Security (JWT + refresh rotacionado)
- Spring Data JPA
- Hibernate
- Jackson 3 (`tools.jackson.*` para databind; anotações `com.fasterxml.jackson.annotation.*` ainda usadas onde necessário)
- Spotless, PMD, SpotBugs e JaCoCo

## Banco

- PostgreSQL
- Flyway (`backend/src/main/resources/db/migration/`)

## Relatórios

- HTML/CSS com impressão nativa do navegador (relatório de frequência por período)
- Exportação Excel (XLSX) para frequência e para chamada de liderança (`/relatorios/.../export`)
- JasperReports permanece no roadmap

## Infraestrutura

- Docker / Docker Compose (local: teto de memória no `backend` e no `postgres`; JVM com `MaxRAMPercentage=60` no Compose)
- Render (ver `docs/deploy-render.md`)
- Observabilidade: `traceId` em Problem Details e Actuator (ver `docs/observability.md`)

## CI/CD

- GitHub Actions
- Husky + lint-staged + commitlint (pre-commit e commit-msg)

## Estrutura Backend

Pacote-por-domínio em `br.com.sgd`:

- `adolescente`
- `audit`
- `auth`
- `common` (contratos compartilhados, como `PaginaResponse`)
- `config`
- `exception`
- `familia` (ficha 1:1 do adolescente)
- `frequencia` (encontros, chamada, prazo de lançamento, job de fechamento)
- `health`
- `lideranca` (`/chamadas-lideranca` — presença de discipuladores/co-líderes)
- `observability`
- `organizacao` (gerências, discipulados, co-líderes)
- `painel` (`/painel/lider`, `/painel/gerencia`, `/painel/admin`, `/painel/desempenho-discipulados`)
- `relatorio`
- `user`

Cada pacote de domínio concentra controller, service, repository e entidades relacionadas.

### Convenções pós-Spring Boot 4 (#89)

- Starters de teste: `spring-boot-starter-webmvc-test`, `…-security-test`, `…-data-jpa-test`. Em testes HTTP, `@AutoConfigureMockMvc` vem de `org.springframework.boot.webmvc.test.autoconfigure`.
- Specifications: use `Specification.unrestricted()` no lugar de `Specification.where(null)` / retornar `null` como “sem filtro”.
- Jackson 3: `ObjectMapper` / `JsonNode` / `TypeReference` em `tools.jackson.*`; `JsonProcessingException` vira `JacksonException`; em `JsonNode`, preferir `asString()` a `asText()`.
- `GET /autenticacao/eu` só aceita principal `User`; outro tipo dispara `InvalidTokenException` (tratado como não autenticado).

### Fluxos operacionais relevantes

```mermaid
flowchart LR
  UI[Frontend features] --> API["/api/v1"]
  API --> Auth[auth]
  API --> Org[organizacao]
  API --> Adol[adolescente]
  API --> Fam[familia]
  API --> Freq[frequencia]
  API --> Lid[lideranca]
  API --> Painel[painel]
  API --> Rel[relatorio]
  Freq --> JobFecha[FechamentoFrequenciaJob]
  Freq --> Adol
  Adol --> GoeBoot[AfastamentoGoeAutomatico]
  JobFecha --> DB[(PostgreSQL)]
  Freq --> DB
  Lid --> DB
  Painel --> DB
  Rel --> DB
  GoeBoot --> DB
```

- **Prazo de lançamento**: sexta-feira lançável até domingo 23:59:59 `America/Sao_Paulo` para líder/co-líder em discipulado padrão; admin ignora o prazo. Discipulados de formação não têm esse prazo.
- **Janela da chamada**: primeiro `PUT .../frequencias` grava `chamadaSalvaEm`; depois disso, líderes têm 3 horas; admin sempre pode.
- **Fechamento automático**: após o prazo, `FechamentoFrequenciaJob` (cron `0 20 3 * * *`, `America/Sao_Paulo`) marca sexta sem chamada de discipulado padrão como `NAO_REALIZADO` com justificativa padrão e `fechamentoAutomatico=true`. ADMIN pode reverter e preencher a chamada sem limpar o flag; só ADMIN exclui o encontro (`DELETE /encontros/{id}`). Formação não entra no job.
- **Inativação**: RN019 — somente manual no escopo do líder/gerente/ADMIN; ausência não altera `ativo` automaticamente. A migração `V24__reativar_adolescentes.sql` reativou todos os cadastros com `ativo=false` (incluindo os que o job antigo havia desligado).
- **Afastamento GOE**: após salvar a chamada, `ChamadaService` avalia ausentes elegíveis (`AdolescenteService.afastarParaGoeSeElegivel`). Na subida, `AfastamentoGoeAutomatico` (`ApplicationRunner`) aplica o mesmo critério a quem já cumpre quatro faltas em seis semanas nos grupos regulares (RN043).
- **Anonimização LGPD**: `DELETE /adolescentes/{id}/dados-pessoais` (ADMIN) mascara dados pessoais e a ficha de família, preservando frequências (RN062 / UC013). O `PATCH` do adolescente não bloqueia por `anonimizado_em`.
- **Auditoria**: gravação em `br.com.sgd.audit.AuditLog` a partir de auth, usuários, encontros/chamada/visitantes e automações de adolescente; consulta `GET /auditoria` (ADMIN, UC014). Schema e catálogo: [05-modelo-de-dados.md](05-modelo-de-dados.md#auditoria). Sem UI.
- **Redefinição de senha**: `PasswordResetNotifier` — `LocalPasswordResetNotifier` (`local`/`test`, token no log) vs `ProductionPasswordResetNotifier` (`!local & !test`, JavaMail + `MAIL_FROM` / `PASSWORD_RESET_FRONTEND_URL` / `SMTP_*`). Compose usa perfil `docker` → caminho de produção.
- **Observação do encontro**: campo opcional atualizado via `PATCH /encontros/{id}` (não entra no `POST` de criação).
- **Chamada de liderança**: ADMIN salva presença parcial por discipulado regular (`PUT /chamadas-lideranca`); conflito de pessoa já lançada no dia exige `confirmarAtualizacao` (RN055–RN057). Formação fica fora da grade.
- **Desempenho dos discipulados**: `GET /painel/desempenho-discipulados` agrega presença mensal (encontros `REALIZADO`) e tamanho do grupo por vínculo vigente; só regulares; ADMIN global / GERENTE na gerência (RN061). Sem tabelas próprias — lê `encontros`, `frequencias` e `vinculos_adolescente_discipulado`.
- **Exclusão de gerência**: ADMIN pode `DELETE /gerencias/{id}` somente se não houver discipulados associados (RN060).

## Estrutura Frontend

Rotas autenticadas: `/app/{seção}` (`app/appNavigation.ts`). Mapa de menu por perfil: [06-wireframes.md](06-wireframes.md).

Organização por feature em `frontend/src`:

- `app/` — shell (`App`, `AuthenticatedApp`, `theme`, `main`, navegação)
- `shared/` — HTTP client, tipos, charts e UI (`DiscipuladoLiderancaInfo`, etc.)
- `features/` — módulos de domínio:
  - `auth`
  - `users`
  - `organizacao` (inclui `DiscipuladoPerformance` — aba Desempenho)
  - `adolescentes`
  - `familia`
  - `frequencia`
  - `lideranca` (`LeadershipAttendance`)
  - `dashboards` (visão executiva admin/gerência, líder, detalhe; gerência embute desempenho)
  - `relatorios`
- `test/` — setup do Vitest (`setup.ts`), utilitários (`test-utils`) e `viewport.ts`

Imports entre pastas usam o alias `@/*`.

### Viewport nos testes Vitest (jsdom 31)

jsdom 31 avalia media queries CSS contra a tela interna (`1024×768` por padrão). Trocar só `window.innerWidth` / `matchMedia` **não** atualiza estilos calculados. Use `setViewport(width)` / `resetViewport()` de `frontend/src/test/viewport.ts` (o setup já reseta após cada teste). Exemplo: `AuthenticatedApp.test.tsx` mocka mobile/desktop via esse helper.

### Sessão e armazenamento no navegador

- Tokens: `shared/api/httpClient.ts` persiste `sgd.access-token` e `sgd.refresh-token` em `localStorage` (sobrevive a fechar a aba; necessário em Safari/iOS). Valores antigos em `sessionStorage` são migrados na leitura e removidos.
- Renovação: em resposta `401`, o client chama `POST /autenticacao/atualizar-token` uma vez; se falhar, dispara `sgd:session-expired` e limpa ambos os storages. `App.tsx` escuta o evento, volta ao login e mostra “Sua sessão expirou. Entre de novo.”
- Preferências locais (não são credenciais): `sgd:sidebar-collapsed`, `sgd:color-mode`.
- Base da API no bundle: `VITE_API_ORIGIN` → `buildApiBaseUrl` → `{origin}/api/v1`. Em Compose/produção o frontend estático aponta para a origem pública da API.
- Chamada suja: `useBeforeUnload` + `DiscardChangesDialog` em frequência e chamada de liderança; `AuthenticatedApp` intercepta troca de seção enquanto `chamadaSuja`.

### Dashboards

| Perfil | Componente principal | API |
| --- | --- | --- |
| ADMIN | `ExecutiveDashboard` (`escopo=admin`) + `AdminDashboard`; Estrutura → Desempenho | `GET /painel/admin`, `GET /painel/desempenho-discipulados` |
| GERENTE | `ExecutiveDashboard` (`escopo=gerencia`) + `ManagerDashboard` (inclui desempenho embutido) | `GET /painel/gerencia`, `GET /painel/desempenho-discipulados` |
| DISCIPULADOR / CO_LIDER | `LeaderDashboard` | `GET /painel/lider` |
| ESCRITORIO_LISTAGEM_DISCIPULADO | Sem dashboard; Estrutura (somente leitura) e Adolescentes | `GET /discipulados`, `GET /adolescentes` |

Perfis acumulados recebem a união das visões; o painel “Meu discipulado” sempre usa a associação de liderança. Desempenho dos discipulados é exclusivo de ADMIN/GERENTE (RN061). O perfil de escritório não recebe painéis, chamadas, relatórios nem fichas de família (RN063).
