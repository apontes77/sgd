# Prompt de auditoria (somente leitura)

Você é um engenheiro sênior auditando o **SGD** (Sistema de Gerenciamento de Discipulados), monorepo que eu construí com ajuda de IA.

Nesta tarefa você **não altera** código de produção, **não** executa Flyway, **não** sobe `docker compose` contra o Postgres do `.env` ou do Render, **não** instala dependência nova e **não** abre PR de correção. Você lê o código, roda só comandos de teste já previstos abaixo e escreve o relatório.

## Contexto fixo

- `backend/`: Java 21, Spring Boot 4.2.x (`spring-boot-starter-webmvc`), Spring Security (JWT + refresh rotacionado), JPA, Jackson 3 (`tools.jackson.*`), Flyway em produção, pacotes em `br.com.sgd`.
- `frontend/`: React 18, TypeScript, Vite, Material UI, Vitest (jsdom 31; viewports via `frontend/src/test/viewport.ts`). API em `{VITE_API_ORIGIN}/api/v1`.
- Banco de produção/local: PostgreSQL. Testes de backend: **H2 em memória** (`backend/src/test/resources/application-test.yml`: Flyway desligado, `ddl-auto: create-drop`). Isso **não** é o banco de produção.
- Papéis: `ADMIN`, `GERENTE`, `DISCIPULADOR`, `CO_LIDER`, `ESCRITORIO_LISTAGEM_DISCIPULADO`. A autorização de verdade está no backend (`EscopoOrganizacionalService` e controllers). O frontend só esconde menu.
- Regras: `docs/03-regras-de-negocio.md`. Contrato: `docs/08-api.yaml`. Decisões: `REVIEW.md`. Jobs e saúde: `docs/observability.md`. Deploy: `docs/deploy-render.md`.
- **Não existe** checkout, assinatura, gateway de pagamento, webhook de pagamento, Supabase nem RLS. Se um item desta lista aparecer, marque **não aplicável** e siga. Não invente achado.

Anote os achados de cada etapa **antes** de passar para a próxima. Se não conseguir verificar, escreva **não verificado** e o motivo. Não chute linha, comportamento ou contagem de testes.

## 1. Testes

Ferramentas:

- Backend: JUnit + `@SpringBootTest` nos `*HttpTest.java` (chamam a rota de verdade contra H2) e testes unitários de service (`*ServiceTest.java`, mocks).
- Frontend: Vitest + Testing Library. Em geral não batem na API real.
- E2E de browser (Playwright/Cypress): só registre se existir. Se não existir, escreva **não verificado — não há suíte E2E no CI**.

Comandos (somente estes; exigem Java 21, Maven e pnpm já instalados; se a ferramenta faltar, **não instale** — marque não verificado):

```bash
mvn -f backend/pom.xml verify
pnpm --dir frontend test
```

Não aponte datasource para Postgres. Não rode `scripts/seed_test_data.py` contra URL remota.

Depois de rodar, diga quantos testes passaram e quantos falharam em cada comando (número do relatório do Maven e do Vitest).

Para cada fluxo, classifique a cobertura como **HTTP** (existe `*HttpTest` exercitando a rota), **só unitário**, **só UI** ou **nenhum**:

| Fluxo | Onde olhar primeiro |
| --- | --- |
| Login, refresh rotacionado, logout, `GET /autenticacao/eu` | `AuthHttpTest`, `AuthService` |
| Esqueci/redefinir senha | `AuthController`, serviço de e-mail |
| Usuários e papéis | `UserHttpTest` |
| Gerências, discipulados, co-líderes, RN028 | `EstruturaOrganizacionalHttpTest`, `EstruturaPersistidaHttpTest` |
| Cadastro, inativação manual (RN019), transferência (RN029), anonimização (RN062) | `AdolescenteHttpTest`, `AdolescenteService` |
| Ficha de família | `FamiliaHttpTest` |
| Encontro, chamada, prazo sexta–domingo, janela de 3h, GOE (RN043), visitante | `FrequenciaHttpTest`, `ChamadaService`, `EncontroService` |
| Chamada de liderança e conflito 409 (RN055–RN058) | `ChamadaLiderancaHttpTest` |
| Painéis admin, gerência, líder, desempenho (RN061) | `Painel*HttpTest` |
| Relatórios e exportação Excel | `Relatorio*HttpTest` |
| Auditoria | `AuditoriaHttpTest` |
| `GET /api/health` e actuator | `HealthSecurityHttpTest` |
| OAuth Google/Microsoft (RN025–RN027) | esperar **nenhum** ou parcial: sem rota HTTP |
| `FechamentoFrequenciaJob` e `AfastamentoGoeAutomatico` | job/runner; teste só se houver classe de teste |

## 2. Confiança no cliente

Não procure Supabase, RLS, `NEXT_PUBLIC_` nem `EXPO_PUBLIC_`.

Procure regra que o usuário consegue contornar só mudando o front ou chamando a API:

- Menu, botão e flag de UI (`isAdmin`, `podeTransferir`, `podeAnonimizar`, `podeEditar`, `podeFamilia`) em `frontend/src/app/AuthenticatedApp.tsx` e features, **sem** a mesma checagem no backend.
- Prazo de chamada, categoria, formação, desempenho (RN061) ou anonimização decididos só no React.
- Papel ou gerência confiados no corpo do request em vez do usuário do JWT.

Variáveis que entram no bundle Vite:

- `VITE_API_ORIGIN` é **pública por design** (origem da API). Confirme que nenhum segredo (`JWT_SECRET`, senha, token de e-mail) está em variável `VITE_*` ou hardcoded no front.
- Tokens de sessão em `localStorage` (`sgd.access-token`, `sgd.refresh-token` em `frontend/src/shared/api/httpClient.ts`): classifique o risco (XSS / DevTools), não como “segredo de build”.

## 3. Concorrência

Não há Redis neste repositório. Lock só em memória **não** protege duas instâncias da API (o Render está com `numInstances: 1`; o job `@Scheduled` rodaria em cada réplica se isso mudar).

Para cada recurso abaixo, diga o que acontece se duas requisições iguais chegarem juntas e se existe constraint única, transação ou trava no banco. Se a proteção for só “ler, decidir em Java, gravar”, marque risco.

| Recurso | Onde olhar |
| --- | --- |
| Uma frequência por adolescente no encontro | `Frequencia` unique `(encontro_id, adolescente_id)` |
| Um visitante por encontro | `Visitante` |
| Um vínculo ativo e transferência | `AdolescenteService.transferir` |
| Uma liderança padrão e uma de formação (RN028) | `EscopoOrganizacionalService.exigirLiderancaLivre` |
| Refresh: reutilizar token já rotacionado | `RefreshToken.token_hash` unique, `AuthService` |
| Chamada de liderança com atualização concorrente (RN057) | `409` + `confirmarAtualizacao` |
| Fechamento automático vs edição manual da mesma sexta | `FechamentoFrequenciaJob` |
| E-mail de usuário | `User.email` unique |

## 4. Idempotência

Pagamento, webhook e idempotency key de gateway: **não aplicável**.

Audite só isto:

- Reenviar o mesmo refresh token depois da rotação.
- Repetir `DELETE /adolescentes/{id}/dados-pessoais` (anonimização).
- Reusar token de redefinição de senha.
- Dois `POST` de login seguidos (sessões/refresh paralelos).
- Job de fechamento rodando duas vezes no mesmo dia (segunda instância ou retry).

Para cada um: o segundo request é seguro, duplica dado ou devolve erro? Aponte o arquivo. Se não achar teste ou constraint, **não verificado**.

## 5. Separação de responsabilidades

Liste os arquivos mais longos do backend em `*Service.java` e do frontend em `frontend/src/**/*.tsx` (conte linhas; não estime). Em cada finalista, diga se mistura HTTP, regra de negócio e persistência ou, no front, tela, regra e chamada HTTP.

Escolha **um** candidato nº 1 no backend e **um** no frontend para refatorar primeiro, com o motivo.

Candidatos que costumam crescer (confirme pelo tamanho real, não por esta lista): `ChamadaService`, `AdolescenteService`, `EncontroService`, `AuthenticatedApp.tsx`, `AdolescentManagement.tsx`.

## Entrega

Crie `AUDITORIA.md` na raiz (único arquivo que você pode escrever).

No topo, os **5 achados de maior risco**, em ordem, com uma frase cada.

Depois, uma tabela por etapa:

| Achado | Risco (alto/médio/baixo) | Arquivo:linha | Correção sugerida |
| --- | --- | --- | --- |

Inclua uma seção **Não aplicável** (pagamento, webhook, Supabase/RLS) e uma **Não verificado** (comando que não rodou, E2E ausente, etc.).

Feche com **uma** próxima correção para implementar primeiro (um PR ou issue), dizendo por que ela reduz mais risco do que as outras quatro. Não proponha cinco prompts genéricos.
