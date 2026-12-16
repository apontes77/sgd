# Observabilidade

O backend não usa OpenTelemetry nesta versão. A correlação de erros nas respostas `application/problem+json` usa um `traceId` gerado como UUID por requisição/erro.

## Saúde operacional

| Endpoint | Autenticação | O que cobre |
| --- | --- | --- |
| `GET /api/health` | Público | Liveness simples (`status` + `timestamp`); **não** consulta o banco |
| `GET /actuator/health/readiness` | Público | Readiness da aplicação e do indicador `db` |
| `GET /actuator/health/**` | Público (demais probes Spring) | Uso operacional; não faz parte do contrato de negócio (`docs/08-api.yaml`) |

Em produção (Render): métricas de memória/restarts e logs do serviço no painel. A API roda com **uma** instância — jobs `@Scheduled` executam em cada réplica.

## Jobs agendados e automações (`America/Sao_Paulo`)

| Componente | Quando roda | Efeito |
| --- | --- | --- |
| `FechamentoFrequenciaJob` | Cron `0 20 3 * * *` (03:20) | RN047 — sextas de discipulado **padrão** sem chamada viram `NAO_REALIZADO` com `fechamentoAutomatico` |
| `AfastamentoGoeAutomatico` | Uma vez na **subida** (`ApplicationRunner`; não é `@Scheduled`) | RN043 — aplica afastamento GOE a quem já cumpre o critério nos grupos regulares |
| GOE / promoção de visitante | Ao **salvar chamada** (`ChamadaService`) | RN043 / RN042 — mesmas regras de elegibilidade; ignoram anonimizados |

Inativação de adolescente (RN019) é **manual** — não há job agendado. Formação (`emFormacao`) fica fora do fechamento automático e do afastamento GOE na chamada.

## Trilha de auditoria de negócio

Além dos logs da JVM, eventos de domínio ficam na tabela `auditoria` e são consultáveis por ADMIN em `GET /api/v1/auditoria` (UC014). Catálogo de entidades/ações: [05-modelo-de-dados.md](05-modelo-de-dados.md#auditoria). Em perfil `local`/`test`, o token de redefinição de senha também aparece no log da API — não use esse perfil em produção.

## Proteção de dados

Não registre senhas, JWTs, refresh tokens, tokens de redefinição, cabeçalho `Authorization`, corpos completos de requisição/resposta, parâmetros SQL ou dados pessoais. Tokens de sessão no frontend ficam em `localStorage` (`sgd.access-token` / `sgd.refresh-token`) — trate dumps de browser/DevTools como material sensível.
