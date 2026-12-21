# API do Sistema de Gerenciamento de Discipulados

O contrato executável está em [08-api.yaml](08-api.yaml), no padrão OpenAPI 3.1. Ele é a fonte de verdade para implementação, testes de contrato e Swagger UI.

## Visão geral

- URL-base local: `http://localhost:8080/api/v1`
- Formato: JSON em UTF-8; datas seguem ISO 8601 e regras de negócio usam `America/Sao_Paulo`.
- Autenticação: `Authorization: Bearer <accessToken>`.
- Recursos usam português, no plural: `/usuarios`, `/gerencias`, `/discipulados`, `/adolescentes` e `/encontros`.

## Convenções

Listagens paginadas aceitam `page` (inicia em `0`) e `size` (máximo `100`). Filtros específicos são definidos por rota, como `ativo`, `gerenciaId`, `discipuladoId`, `dataInicio` e `dataFim`.

Erros usam `application/problem+json` com `type`, `title`, `status`, `detail` e `traceId`. Os códigos usuais são `400`, `401`, `403`, `404` e `409`.

Usuários, adolescentes e discipulados não são excluídos fisicamente. Use `PATCH` com `ativo: false`, preservando histórico e auditoria. Pedido de eliminação de dados pessoais do adolescente usa `DELETE /adolescentes/{id}/dados-pessoais` (ADMIN, RN062): mascara identidade e ficha de família, mantém frequências agregadas.

## Autenticação

| Operação | Rota | Acesso |
| --- | --- | --- |
| Login | `POST /autenticacao/login` | Público |
| Renovar sessão | `POST /autenticacao/atualizar-token` | Público, com refresh token |
| Logout | `POST /autenticacao/logout` | Público, com refresh token (revoga o refresh) |
| Solicitar redefinição | `POST /autenticacao/esqueci-a-senha` | Público |
| Redefinir senha | `POST /autenticacao/redefinir-senha` | Público, com token único |
| Consultar sessão | `GET /autenticacao/eu` | Autenticado |

O refresh token é rotacionado a cada renovação. Durações padrão: access `15` minutos (`JWT_ACCESS_TOKEN_MINUTES`), refresh `7` dias (`JWT_REFRESH_TOKEN_DAYS`), token de redefinição `60` minutos (`PASSWORD_RESET_MINUTES`). Tokens de redefinição não são expostos pela API e devem ser entregues por provedor transacional de e-mail.

No frontend, a sessão persiste em `localStorage` (`sgd.access-token` / `sgd.refresh-token`); ver [07-arquitetura.md](07-arquitetura.md).

## Autorização

| Recurso | ADMIN | GERENTE | DISCIPULADOR | CO_LIDER | ESCRITORIO_LISTAGEM_DISCIPULADO |
| --- | --- | --- | --- | --- | --- |
| Usuários e perfis | Total | Não | Não | Não | Não |
| Gerências | Total (inclui `DELETE` sem discipulados) | Própria, leitura | Não | Não | Não |
| Discipulados | Total | Da gerência | Próprio | Próprio, leitura limitada | Todos os regulares, leitura |
| Adolescentes — leitura | Total | Da gerência | Próprio | Próprio | Membros dos regulares, leitura |
| Adolescentes — cadastro/edição/inativação | Total | Da gerência | Próprio | Próprio | Não |
| Adolescentes — anonimização (`DELETE .../dados-pessoais`) | Total | Não | Não | Não | Não |
| Adolescentes — transferência | Total | Da gerência (origem e destino) | Se lidera origem e destino | Se lidera origem e destino | Não |
| Ficha / listagem de famílias | Total | Da gerência | Próprio | Próprio | Não |
| Encontros e chamada | Total | Da gerência, leitura | Próprio (formação: titular) | Próprio (não lança formação) | Não |
| Chamada de liderança | Total | Não | Não | Não | Não |
| Relatório diário / período de frequência | Todos | Gerências ativas próprias (só regular) | Grupos liderados (regular e formação) | Grupos liderados (só regular) | Não |
| Relatório de chamada de liderança | Total | Não | Não | Não | Não |
| Painel do discipulado | Se também for líder | Se também for líder | Próprio | Próprio | Não |
| Desempenho dos discipulados | Total (regulares) | Própria gerência | Não | Não | Não |
| Auditoria | Total | Não | Não | Não | Não |

Além do perfil, a API valida o vínculo do usuário com o discipulado solicitado.

Os acessos são cumulativos: `GERENTE + DISCIPULADOR` recebe “Minha gerência” e “Meu discipulado”; `ADMIN + DISCIPULADOR` recebe o painel administrativo e “Meu discipulado”. Administradores não exercem o papel de gerente no cenário atual, sem impedir futuras combinações de perfis.

## Regras importantes

- Um adolescente possui somente um vínculo ativo por vez; transferências usam `POST /adolescentes/{adolescenteId}/vinculos` e preservam o histórico.
- Um discipulado padrão tem exatamente um discipulador, uma gerência e até dois co-líderes. Discipulado de formação (`emFormacao`) tem discipulador, não tem gerência nem co-líder, e não subdivide os membros por categoria nem faixa etária.
- Um encontro é `REALIZADO` ou `NAO_REALIZADO`; há no máximo um encontro por discipulado/data. A não realização exige justificativa, pode ser registrada por `ADMIN` ou pelo `DISCIPULADOR` do próprio grupo e somente `ADMIN` pode revertê-la.
- A observação do encontro (`observacao`, até 500 caracteres) é opcional, distinta da justificativa, e é alterada via `PATCH /encontros/{id}` com auditoria (RN059).
- Há uma única frequência por adolescente e encontro.
- A chamada usa os vínculos ativos atuais sem comparar a data de início do vínculo com a data do encontro; em discipulado padrão, discípulos (`DISCIPULO`) são obrigatórios na chamada, e GOE/visitantes entram só como `PRESENTE` quando comparecem (RN049). Em formação, todos os membros ativos entram na chamada como presente/ausente, sem essa subdivisão (RN054). Participantes anteriormente registrados de discípulos permanecem disponíveis para preservar o histórico.
- Ao `PUT /encontros/{id}/frequencias`, o servidor promove visitante elegível a discípulo (RN045) e afasta discípulo elegível para `DISCIPULO_GOE` (RN043) sem confirmação. Não existe mais `GET /adolescentes/alertas-goe`. Quem já cumpre o critério de faltas é afastado também na subida da API (`ApplicationRunner`).
- Discipulador e co-líder podem lançar a frequência de uma sexta de discipulado padrão até o domingo subsequente (23:59, `America/Sao_Paulo`). Discipulados de formação não têm esse prazo. A janela de três horas para editar a chamada começa no primeiro `PUT /encontros/{id}/frequencias` (`chamadaSalvaEm`); após isso, somente `ADMIN` pode alterar. Sem lançamento até o prazo, o sistema fecha a sexta do grupo padrão como `NAO_REALIZADO` com justificativa automática e `fechamentoAutomatico=true`. `ADMIN` pode reverter esse encontro para `REALIZADO` e preencher a chamada; o flag permanece (RN052). Somente `ADMIN` pode `DELETE /encontros/{id}` (RN053). Todas as alterações são auditadas.
- Discipulador e co-líder registram encontros realizados, chamadas e visitantes somente nos discipulados em que exercem liderança; o `DISCIPULADOR` também informa a não realização e sua justificativa no próprio grupo. Em formação, somente `ADMIN` e o discipulador titular lançam frequência. `ADMIN` pode executar essas ações em qualquer discipulado ativo. `GET`/`PUT /encontros/{id}/visitantes` lê e grava a quantidade de visitantes avulsos (`quantidade`; leitura sem registro prévio devolve `0`).
- Gerentes visualizam no painel as não realizações e justificativas dos discipulados da própria gerência, sem permissão de alteração. Os relatórios de frequência (período e diário) incluem encontros `NAO_REALIZADO` com justificativa; os indicadores dos painéis não.
- Discipulador e co-líder cadastram, atualizam e inativam adolescentes somente no próprio discipulado; gerente na própria gerência; ADMIN com superacesso. Transferências (`POST .../vinculos`): ADMIN global, GERENTE com origem/destino na gerência, ou liderança de origem e destino (RN029). A UI expõe “Transferir” para ADMIN e GERENTE; DISCIPULADOR/CO_LIDER usam a API se precisarem.
- Cada adolescente possui ficha de família 1:1 (RN048). Em `POST /adolescentes`, `familia` é obrigatória para ADMIN/GERENTE; DISCIPULADOR/CO_LIDER podem informar a ficha no body (persistida) ou omiti-la, caso em que nasce como “Não consta” (RN051). `GET`/`PUT /adolescentes/{id}/familia` e `GET /familias` estão disponíveis para ADMIN, GERENTE, DISCIPULADOR e CO_LIDER no respectivo escopo. O perfil `ESCRITORIO_LISTAGEM_DISCIPULADO` não acessa fichas de família. A listagem `GET /familias` é paginada; filtros opcionais combinam em **AND** (UC012): `busca` (nome do adolescente ou discipulado, case-insensitive), `situacaoFicha` (`PREENCHIDA` se algum responsável tem nome exatamente diferente de “Não consta”; senão `NAO_CONSTA`), `situacaoIgreja`, `situacaoPais`, um `tipoDesafio` (`FINANCEIRO`/`EMOCIONAL`/`ESPIRITUAL` — flag correspondente verdadeira) e `situacaoIntervencao` (`NAO_CONSTA` = intervenção nula, em branco ou “Não consta” com trim e comparação case-insensitive; `REGISTRADA` = qualquer outro texto).
- Um usuário exerce liderança em no máximo um discipulado padrão e em no máximo um discipulado de formação. O acúmulo dos dois tipos é permitido.
- Chamada de liderança (ADMIN): `GET`/`PUT /chamadas-lideranca?data=` registra presença de discipuladores e co-líderes atuais dos discipulados regulares ativos (formação fora da grade). O `PUT` é parcial e mescla por discipulado (RN056). Uma pessoa só pode constar uma vez por data; conflito de atualização devolve `409` com `conflitos` até `confirmarAtualizacao: true` (RN057). Relatório e Excel: `/relatorios/chamadas-lideranca` (RN058).
- `DELETE /gerencias/{id}` (ADMIN) remove fisicamente a gerência somente se não houver discipulados associados; caso contrário `409` (RN060).
- Permissões e painéis são cumulativos. O painel “Meu discipulado” sempre usa a associação de liderança, mesmo quando o usuário também é `ADMIN` ou `GERENTE`.
- Desempenho dos discipulados (`GET /painel/desempenho-discipulados`): `ADMIN` e `GERENTE` (escopo da gerência ativa). Período até 24 meses. Só discipulados regulares; séries mensais de presença (encontros `REALIZADO`, presentes por categoria + ausentes) e tamanho do grupo por vínculos vigentes no fim do mês (RN061).
- Inativação (RN019): somente manual (`ativo=false` via atualização do adolescente). Distinta da anonimização (RN062).
- Anonimização (RN062 / UC013): só `ADMIN`; UI em Adolescentes → “Excluir dados”. Resposta de listagem passa a exibir `anonimizado: true` e nome mascarado.
- O relatório por período reúne a união dos escopos dos perfis do usuário, aceita de um dia a 12 meses, inclui encontros realizados e não realizados (com justificativa) e devolve totais no `resumo`. `GET /relatorios/frequencia`, `GET /relatorios/frequencia-diaria` e `GET /relatorios/frequencia/export` aceitam `emFormacao` (padrão `false`): `false` lista só discipulados regulares e `true` só os de formação. `resumo.presentes` e `resumo.ausentes` consideram só a categoria `DISCIPULO` nos grupos regulares; em formação, todos os membros da chamada entram nesses totais. `goe` conta `DISCIPULO_GOE` presentes; visitantes nominais e avulsos seguem em `visitantes` (ambos zerados na formação). A exportação Excel soma Presentes + Visitantes + GOE no total e preenche Observação estrutura com a observação do discipulado na chamada de liderança da mesma data; o arquivo de formação usa o prefixo `frequencias-formacao-`. A lista nominal de participantes (`participantes`) é preenchida na consulta de um único dia (`dataInicio` igual a `dataFim`, ou `GET /relatorios/frequencia-diaria`) e, no relatório de formação, em qualquer período; a impressão A4 e o salvamento em PDF usam o diálogo nativo do navegador.

## Domínios disponíveis

| Domínio | Rotas principais |
| --- | --- |
| Usuários | `/usuarios` |
| Estrutura | `/gerencias`, `/discipulados`, `/discipulados/liderados`, `/discipulados/{id}/co-lideres` |
| Cadastro | `/adolescentes`, `/adolescentes/{id}/vinculos`, `/adolescentes/{id}/familia`, `/adolescentes/{id}/dados-pessoais`, `/familias` |
| Frequência | `/encontros`, `/encontros/{id}/frequencias`, `/encontros/{id}/visitantes` |
| Liderança | `/chamadas-lideranca` |
| Indicadores | `/painel/lider`, `/painel/gerencia`, `/painel/admin`, `/painel/desempenho-discipulados` |
| Relatórios | `/relatorios/frequencia-diaria`, `/relatorios/frequencia`, `/relatorios/frequencia/export`, `/relatorios/chamadas-lideranca`, `/relatorios/chamadas-lideranca/export`, `/relatorios/adolescentes/export` |
| Auditoria | `/auditoria` |

`GET /auditoria` (ADMIN, UC014): paginação `page`/`size` (`size` 1–100, padrão 20), ordenação fixa por `data_hora` descendente, filtros opcionais `entidade` e `usuarioId`. Resposta paginada (`content`, `page`, `size`, `totalElements`, `totalPages`). Cada item expõe `detalhes` como objeto: registros gravados como JSON viram mapa; texto livre (ex.: ações de `ADOLESCENTE`) aparece como `{ "texto": "..." }`.

Entidades/ações no código: `USUARIO` (`LOGIN`, `LOGOUT`, `CRIACAO`, `ATUALIZACAO`, `SOLICITACAO_REDEFINICAO_SENHA`, `REDEFINICAO_SENHA`); `ENCONTRO` (`CRIAR`, `ALTERAR`, `EXCLUIR`, `FECHAMENTO_AUTOMATICO` — detalhe JSON com `operacao` `CRIAR` ou `CONVERTER`); `FREQUENCIA` (`SUBSTITUIR_CHAMADA`); `VISITANTE` (`ALTERAR`); `ADOLESCENTE` (`PROMOVER_VISITANTE`, `AFASTAR_GOE_AUTOMATICO`, `ANONIMIZACAO_DADOS_PESSOAIS`). Jobs/runners podem gravar com `usuarioId` nulo. Catálogo e lacunas (ex.: transferência sem auditoria): [05-modelo-de-dados.md](05-modelo-de-dados.md#auditoria). Sem UI dedicada.

`GET /api/health` e `/actuator/health/**` são operacionais (públicos) e ficam fora deste contrato de negócio — ver [observability.md](observability.md).

A listagem de discipulados inclui `discipuladorNome` para busca tipável e contexto de liderança na UI. Os painéis administrativo e de gerência consideram somente gerências ativas; o de gerência também devolve `discipuladorNome` por discipulado e a lista de encontros não realizados do período. A grade de `GET /chamadas-lideranca` devolve os discipulados regulares ativos e, quando a pessoa já tem lançamento no dia, o campo `registroDoDia` (grupo e situação). O desempenho dos discipulados devolve, por grupo regular, `frequencia[]` e `discipulos[]` mensais; a UI agrega recortes (sexo, faixa, gerência) no cliente.

Consulte o arquivo OpenAPI para payloads, enums, respostas e códigos de status completos.
