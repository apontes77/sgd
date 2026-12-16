# Deploy no Render

O arquivo `render.yaml` cria os três recursos de produção do SGD:

- `sgd-web`: site estático React/Vite;
- `sgd-api`: serviço web Docker com uma única instância;
- `sgd-db`: PostgreSQL 16 gerenciado (`basic-256mb`, 1 GB de disco), sem acesso externo.

## Pré-requisitos

1. Repositório conectado ao Render e ao GitHub Actions.
2. Workspace Render com cobrança habilitada, porque o banco gratuito não possui recuperação adequada para produção.
3. Provedor SMTP configurado.

## Primeiro deploy

1. No Render, crie um Blueprint a partir do `render.yaml`.
2. Preencha os valores marcados com `sync: false`:

   | Variável | Conteúdo |
   | --- | --- |
   | `ADMIN_INITIAL_EMAIL` | E-mail do primeiro administrador |
   | `ADMIN_INITIAL_PASSWORD` | Senha aleatória temporária |
   | `MAIL_FROM` | Remetente autorizado pelo SMTP |
   | `SMTP_HOST` | Host SMTP |
   | `SMTP_USERNAME` | Usuário SMTP |
   | `SMTP_PASSWORD` | Senha SMTP |

3. Aguarde primeiro o banco e depois a API. O Flyway aplica as migrações no startup; a API só fica pronta quando a aplicação e o indicador `db` estiverem saudáveis.
4. Aguarde o build do frontend. `VITE_API_ORIGIN` é preenchida com a URL pública da API pelo próprio Blueprint.
5. Faça os testes de fumaça descritos abaixo.
6. Entre com o administrador, valide a recuperação de senha e então apague `ADMIN_INITIAL_EMAIL` e `ADMIN_INITIAL_PASSWORD` do ambiente. Sem ambos os valores, o bootstrap não tenta recriar o usuário.

O entrypoint recebe a URL interna do Render Postgres, extrai somente host e porta e mantém usuário, senha e nome do banco nas referências gerenciadas pelo Blueprint. O banco continua inacessível pela internet.

## Domínio personalizado

Por padrão, frontend e API usam URLs `onrender.com`. Ao adicionar um domínio próprio:

1. configure o domínio do frontend no Render;
2. altere `CORS_ALLOWED_ORIGIN` para a origem HTTPS exata do frontend;
3. altere `PASSWORD_RESET_FRONTEND_URL` para a mesma origem;
4. opcionalmente configure um domínio para a API e atualize `VITE_API_ORIGIN`, provocando um novo build do frontend.

Não use curingas no CORS e não coloque segredos em variáveis `VITE_*`, pois elas fazem parte do bundle público.

## Testes de fumaça

1. `GET /` do frontend retorna `200` por HTTPS.
2. `GET /actuator/health/readiness` da API retorna `UP` e inclui o banco saudável.
3. Login, renovação de token e logout funcionam pelo frontend.
4. Uma escrita simples persiste e pode ser lida novamente.
5. O fluxo de recuperação envia e-mail e abre a URL correta do frontend (`ProductionPasswordResetNotifier`; a API no Render **não** usa o perfil `local`).
6. Opcional (ADMIN): `GET /api/v1/auditoria?page=0&size=5` responde `200` com página de eventos (UC014).

## Memória da API

O `docker-entrypoint.sh` da API aplica, quando `JAVA_TOOL_OPTIONS` ainda não define o teto:

`-XX:MaxRAMPercentage=50.0 -XX:MaxMetaspaceSize=128m -XX:+UseSerialGC -Xss512k`

No Render a API usa o plano `standard` (~2 GB / 1 CPU). Com `MaxRAMPercentage=50.0` o heap fica em torno de 1 GB, com margem para metaspace e memória nativa. No plano `starter` (512 MB), valores altos de heap (ex.: 70%) tendiam a matar o processo com `Out of memory (used over 512Mi)` no startup.

No Compose local o `backend` tem `mem_limit: 768m` e `JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=60.0`, e o Postgres `512m`, para a JVM não ocupar ~70% do WSL/host. Para outro teto, defina `JAVA_TOOL_OPTIONS` com `MaxRAMPercentage` no ambiente do serviço.

## Banco, migrações e restauração

- Mantenha `numInstances: 1`: o job `@Scheduled` (`FechamentoFrequenciaJob`) executa em cada instância.
- Para escalar a API, mova o job para um Render Cron Job ou adicione trava distribuída antes de aumentar `numInstances`.
- Use migrações Flyway no padrão expand/contract. Uma versão não deve remover uma coluna ainda usada pela versão anterior.
- `V24__reativar_adolescentes.sql` reativou todos os adolescentes com `ativo=false` (incluindo os desligados pelo antigo job de inativação por ausência); após essa versão, só inativação manual (RN019).
- Antes de uma migração destrutiva, gere uma exportação lógica manual.
- Trimestralmente, restaure o PITR em um banco novo, execute os testes de fumaça contra a cópia e registre RPO, RTO e resultado.
- Não exclua o banco original antes de validar completamente uma restauração.

## Rollback e troca de credenciais

- O deploy automático ocorre apenas depois que a CI passa. Se uma release falhar, use o rollback do serviço no Render.
- Rollback de código não desfaz migração; por isso as migrações precisam ser retrocompatíveis.
- Para rotacionar o banco, crie uma nova credencial gerenciada, sincronize o Blueprint, redeploye a API, confirme que as conexões antigas cessaram e só então revogue a credencial anterior.
