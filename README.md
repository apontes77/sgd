# SGD — Sistema de Gerenciamento de Discipulados

Monorepo do SGD: API Java/Spring, frontend React e documentação em `docs/`.

## Estrutura

- `backend/`: API Java 21 (Spring Boot 4.2.x, Flyway, JPA, Security/JWT).
- `frontend/`: React + TypeScript + Vite + Material UI.
- `docs/`: regras de negócio, modelo, OpenAPI e operação.
- `scripts/`: seed de testes e carga de estrutura organizacional.
- `compose.yaml`: PostgreSQL + API + interface em ambiente local.

## Executar com Docker

1. Copie `.env.example` para `.env` e altere `POSTGRES_PASSWORD`, `JWT_SECRET` e as credenciais do admin inicial. Variáveis opcionais (`JWT_*`, `CORS_ALLOWED_ORIGIN`) estão documentadas no exemplo; o `compose.yaml` repassa sobretudo `JWT_SECRET` — sem override, vigoram os defaults de `application.yml` / `application-docker.yml`.
2. Execute `docker compose up --build` na raiz do repositório.
3. Interface: `http://localhost:5173`. Saúde da API: `http://localhost:8080/api/health`.

## Executar localmente

PostgreSQL deve estar disponível com as variáveis de `.env`. São necessários Java 21, Maven 3.9+ e Node.js 22+.

```bash
# terminal 1
cd backend
mvn spring-boot:run

# terminal 2
cd frontend
corepack enable
pnpm install
pnpm run dev
```

Contrato da API (prefixo de negócio): `http://localhost:8080/api/v1`. Actuator em `/actuator`.

## Deploy em produção

Deploy recomendado no Render (frontend estático, API Docker, Postgres gerenciado). Consulte [Deploy no Render](docs/deploy-render.md) e [Observabilidade](docs/observability.md).

## Autenticação

Defina `ADMIN_INITIAL_EMAIL`, `ADMIN_INITIAL_PASSWORD` e `JWT_SECRET` no `.env` antes da primeira inicialização. A API cria o administrador somente se esse e-mail ainda não existir.

Rotas (todas sob `/api/v1`):

- `POST /autenticacao/login` — access + refresh token
- `POST /autenticacao/atualizar-token` — renova a sessão e invalida o refresh anterior
- `POST /autenticacao/logout` — revoga o refresh token
- `POST /autenticacao/esqueci-a-senha` e `POST /autenticacao/redefinir-senha`
- `GET /autenticacao/eu` — usuário autenticado
- `/usuarios/**` — gestão de usuários (`ADMIN`)

Durações padrão (`application.yml`, espelhadas em `.env.example`): access token `JWT_ACCESS_TOKEN_MINUTES=15`, refresh `JWT_REFRESH_TOKEN_DAYS=7`, redefinição `PASSWORD_RESET_MINUTES=60`. `CORS_ALLOWED_ORIGIN` deve ser a origem exata do frontend.

No navegador, access/refresh ficam em `localStorage` (`sgd.access-token`, `sgd.refresh-token`). Tokens legados em `sessionStorage` são migrados na leitura. Em `401`, o client tenta um refresh; se falhar, limpa a sessão. Preferências de UI usam `sgd:sidebar-collapsed` e `sgd:color-mode` (também em `localStorage`).

Tokens de redefinição não são expostos pela API. Entrega:

- Perfis `local` / `test`: `LocalPasswordResetNotifier` escreve o token no log da API (`Password reset token for local user ...`).
- Demais perfis (inclui Compose com `SPRING_PROFILES_ACTIVE=docker` e o Render): `ProductionPasswordResetNotifier` exige `MAIL_FROM`, `PASSWORD_RESET_FRONTEND_URL` e SMTP (`SMTP_*`) no startup/envio. Sem perfil `local`, `mvn spring-boot:run` também usa o caminho de produção.

### Dados de teste

```bash
python3 scripts/seed_test_data.py
```

O script lê `ADMIN_INITIAL_EMAIL` / `ADMIN_INITIAL_PASSWORD` (ou `SGD_ADMIN_EMAIL` / `SGD_ADMIN_PASSWORD`). Destinos remotos exigem HTTPS e `--allow-remote`. Ver também [carga de estrutura](scripts/data/README.md).

## Convenções

- Migrações de banco somente em `backend/src/main/resources/db/migration/` (Flyway).
- Endpoints de negócio: `/api/v1/...`. Operacionais Spring: `/actuator`. Liveness simples: `GET /api/health` (sem checar o banco).
- Erros usam `application/problem+json` sem detalhes internos de stack.
- CI valida backend (`mvn verify`) e frontend (lint/test/build) em push e PR.
- Vulnerabilidades (Dependabot, CodeQL, notificações): [docs/seguranca.md](docs/seguranca.md).
- Contrato executável: [docs/08-api.yaml](docs/08-api.yaml). Resumo: [docs/08-api.md](docs/08-api.md).
- Auditoria somente leitura (testes, autorização, concorrência): [AUDITORIA-PROMPT.md](AUDITORIA-PROMPT.md).

## Qualidade local (espelho do CI)

```bash
# backend (Spotless, PMD, SpotBugs, JaCoCo + testes)
mvn -f backend/pom.xml clean verify

# frontend
pnpm --dir frontend install --frozen-lockfile
pnpm --dir frontend run test
pnpm --dir frontend run lint
pnpm --dir frontend run format:check
pnpm --dir frontend run build
```

Atalho do monorepo (quando disponível no ambiente do agent): `bash .cursor/skills/build-quality/scripts/run-quality.sh full`.

## Armadilhas comuns (desenvolvimento)

| Sintoma | Causa provável | O que fazer |
| --- | --- | --- |
| `403` ao lançar frequência na segunda | Prazo sexta→domingo 23:59 (`America/Sao_Paulo`) em grupo padrão | Use admin ou ajuste o relógio/data do encontro nos testes |
| `403` após editar chamada | Janela de 3h a partir de `chamadaSalvaEm` | Somente `ADMIN` altera depois da janela |
| GOE/visitante some da chamada ao desmarcar | Presença opt-in: omitir remove o registro | Esperado (RN049); não envie `AUSENTE` |
| Discípulo vira GOE após salvar a chamada | Quatro `AUSENTE` em seis semanas no vínculo ativo | Esperado (RN043); sem diálogo; motivo fixo; não reverte ao editar/excluir |
| Formação sem prazo/fechamento | Discipulados `emFormacao` não entram no job de domingo | Esperado (RN046/RN047/RN054) |
| Menu “Frequência em formação” ausente | UI só para `ADMIN` ou discipulador com grupo `emFormacao` | Confira `GET /discipulados/liderados` e RN054 |
| Cadastro rejeita sem telefone | Flag `naoPossuiTelefone` (GOE) ou ficha de família incompleta | Enviar a flag/ficha explicitamente (RN048) |
| `409` ao salvar chamada de liderança | Pessoa já lançada no mesmo dia | Confirme com `confirmarAtualizacao: true` (RN057) |
| `409` ao excluir gerência | Ainda há discipulados associados | Realoque ou desative os grupos antes (RN060) |
| Desempenho vazio / sem formação | Só discipulados regulares entram em `/painel/desempenho-discipulados` | Esperado (RN061); use painéis/relatórios de formação |
| Listagem de famílias “some” com vários filtros | Filtros de `GET /familias` combinam em AND (UC012) | Remova um filtro por vez; `tipoDesafio` é um valor por request |
| Adolescente “desaparece” da listagem ativa | Cadastro com `ativo=false` (inativação manual, RN019) | Filtre inativos ou reative via `PATCH`; ausência não inativa sozinha |
| “Excluir dados” ausente / `403` | Só ADMIN anonimiza (RN062) | Use conta ADMIN; ação some se já `anonimizado` |
| “Transferir” não aparece para discipulador/co-líder | UI liga `podeTransferir` só para ADMIN/GERENTE | Esperado; líderes usam `POST .../vinculos` (RN029) se precisarem |
| Diálogo “Descartar alterações?” / `beforeunload` | Chamada ou liderança com alterações não salvas | Salve antes de trocar data/seção ou confirme o descarte |
| Aviso “Sua sessão expirou…” no login | Refresh falhou (`sgd:session-expired`) | Entre de novo; editar o e-mail ou enviar o form limpa o alerta |
| Login Google/Microsoft ausente | OAuth sem rotas HTTP / botões não montados | Esperado (RN025–027 parciais); use e-mail/senha |
| Painel do gerente vazio / `404` | Gerência inativa ou mais de uma ativa | Ative exatamente uma gerência para o usuário |
| Seed/carga remota recusada | Falta `--allow-remote` ou URL sem HTTPS | Siga `scripts/data/README.md` |
| Sessão persiste ao fechar a aba | Tokens em `localStorage` (`sgd.access-token`, `sgd.refresh-token`), não cookie | Esperado até refresh expirar (7 dias), logout ou `401` sem refresh válido; limpe `sgd.*` para forçar logout local |
| `401` em loop / logout inesperado | Refresh expirado/revogado (7 dias) ou logout em outro dispositivo | Faça login de novo; refresh é rotacionado a cada renovação |
| CORS bloqueia o frontend | `CORS_ALLOWED_ORIGIN` difere da origem exata | Use a origem HTTPS/HTTP completa (sem curinga) |
| `/api/health` UP mas readiness DOWN | Health simples não consulta o Postgres | Use `/actuator/health/readiness` |
| API não sobe / “esqueci a senha” falha | Sem perfil `local`/`test`, falta `MAIL_FROM`, `PASSWORD_RESET_FRONTEND_URL` ou SMTP | Preencha as variáveis do `.env.example` ou rode com `-Dspring-boot.run.profiles=local` e leia o token no log |
| Auditoria “não aparece” no menu | Sem tela; só `GET /api/v1/auditoria` (ADMIN) | Ver UC014 e [docs/08-api.md](docs/08-api.md) |
| Compile/teste backend quebra após puxar `main` | Spring Boot 4.2 + Jackson 3 (#89) | Starters `webmvc`/`webmvc-test`; imports `tools.jackson.*`; `Specification.unrestricted()`; `@AutoConfigureMockMvc` em `boot.webmvc.test.autoconfigure` — ver [arquitetura](docs/07-arquitetura.md) |
| Teste Vitest falha em breakpoint MUI / sidebar | jsdom 31 usa tela 1024×768; `innerWidth` sozinho não basta | Use `setViewport` / `resetViewport` de `frontend/src/test/viewport.ts` |
| Escritório não vê formação / famílias / painéis | Perfil `ESCRITORIO_LISTAGEM_DISCIPULADO` é só leitura de regulares (RN063) | Esperado; use ADMIN/GERENTE/líder conforme o caso |

Documentação funcional completa em `docs/` (visão, glossário, regras, casos de uso, modelo e arquitetura). Jobs e saúde: [observability.md](docs/observability.md).
