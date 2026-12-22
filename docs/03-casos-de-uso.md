# Casos de Uso

## UC001 - Login

Ator:
Usuário

Fluxo:

1. Informar credenciais.
2. Validar acesso.
3. Redirecionar para dashboard.

---

## UC002 - Cadastrar Adolescente

Ator:
Administrador, Discipulador ou Co-líder

Fluxo:

1. Acessar cadastro.
2. Selecionar o discipulado (ADMIN/GERENTE usam busca tipável por nome do grupo ou do discipulador; líderes usam o próprio grupo).
3. Conferir o contexto de liderança exibido (discipulador, co-líderes e, quando aplicável, faixa etária).
4. Informar dados, categoria e ficha de família (RN048, RN051); telefone pode ser omitido quando marcado que não possui. O campo `estrutura` aparece para Discípulo, Visitante e listagem de formação; fica oculto (e é limpo) na categoria Discípulo GOE.
5. Salvar.

Fluxo alternativo:

- Se o líder informar outro discipulado, rejeitar com `403` sem persistir o adolescente ou vínculo.
- Sem discipulado selecionado (ADMIN/GERENTE), a tela mostra apenas o total de adolescentes ativos; o detalhe por categoria exige seleção.
- Na tela Estrutura, clicar no nome do discipulado abre Adolescentes já filtrado por aquele grupo (`/app/adolescentes?discipuladoId=`).

---

## UC003 - Registrar Encontro

Ator:
Administrador, Discipulador ou Co-líder

Fluxo:

1. Selecionar data.
2. Informar situação.
3. Salvar.
4. Opcionalmente, informar ou editar a observação do encontro (até 500 caracteres) ao atualizar o registro.

Fluxo alternativo:

- O administrador ou o discipulador do próprio grupo pode selecionar “Não realizado”, sendo obrigatório informar uma justificativa.
- O administrador ou o discipulador responsável pode corrigir a justificativa; somente o administrador pode voltar o encontro para “Realizado”, desde que não haja chamada ou visitantes registrados. Encontros de fechamento automático revertidos pelo administrador preservam o aviso de que o líder não lançou no prazo (RN052).
- Somente o administrador pode excluir o encontro da data (chamada, visitantes e registro), liberando a data para novo lançamento (RN053). A exclusão não desfaz promoção de visitante a discípulo nem afastamento automático para GOE.
- Gerentes consultam as não realizações da própria gerência no painel, sem permissão de alteração.
- A observação é independente da justificativa: pode existir em encontros realizados ou não realizados e não substitui a justificativa obrigatória de não realização.

---

## UC004 - Registrar Frequência

Ator:
Discipulador, Co-líder ou Administrador (frequência regular). Em formação: somente Administrador ou o discipulador titular do grupo (RN054).

Fluxo:

1. Selecionar encontro (menu “Frequência” ou “Frequência em formação”, este último só se o ator tiver permissão de UI conforme RN054).
2. Marcar presença dos discípulos.
3. Opcionalmente marcar presença de GOE e visitantes cadastrados, somente se comparecerem (não se aplica à formação).
4. Salvar (sucesso/erro e aviso da janela de 3h ficam junto do botão).

Fluxo alternativo:

- Após o fechamento automático do prazo, somente o administrador modifica a frequência (reverte para realizado e preenche a chamada), mantendo o aviso de não lançamento pelo líder (RN052).
- Somente o administrador pode excluir a frequência de uma data lançada por engano (RN053).
- GOE e visitantes não entram como falta quando não marcados (RN049). Em discipulado de formação a chamada é uma lista simples, sem essa subdivisão (RN054).
- Ao salvar, visitante com três presenças na janela do primeiro vínculo vira discípulo (RN045). Discípulo com quatro faltas nas últimas seis semanas vira Discípulo GOE (RN043). Nenhuma das duas mudanças pede confirmação; a UI informa “{nome} foi para GOE por quatro ausências.” e remove o nome da lista de discípulos da chamada.
- Com a chamada suja, trocar data/discipulado/seção pede “Descartar alterações?”; fechar a aba dispara `beforeunload`. Busca por nome filtra a lista localmente.

---

## UC005 - Consultar Dashboard

Ator:
Todos

Fluxo:

1. Selecionar período (máximo 24 meses nos painéis).
2. Visualizar métricas.

O acesso é cumulativo: `GERENTE + DISCIPULADOR` visualiza “Minha gerência” e “Meu discipulado”; `ADMIN + DISCIPULADOR` visualiza o painel administrativo (visão executiva) e “Meu discipulado”. Co-líder possui a mesma visão histórica do próprio grupo.

A visão executiva administrativa consome `GET /painel/admin` (gerências ativas, evolução, ranking e encontros não realizados no período). A visão de gerência consome `GET /painel/gerencia` e inclui o nome do discipulador em cada grupo. O desempenho dos discipulados (`GET /painel/desempenho-discipulados`) aparece na aba Estrutura para ADMIN e embutido em “Minha gerência” para GERENTE (RN061).

---

## UC006 - Consultar e imprimir relatório de frequência

Ator:
Administrador, Gerente, Discipulador ou Co-líder

Fluxo:

1. Acessar “Relatórios”.
2. Escolher a aba “Frequência” (discipulados regulares) ou “Frequência em formação” (grupos de formação). Administradores veem as duas abas; discipuladores só veem “Frequência em formação” quando lideram um grupo de formação; gerentes, co-líderes e discipuladores somente de sexta consultam o relatório regular.
3. Selecionar uma data inicial e uma data final, iguais para um único dia ou separadas por no máximo 12 meses.
4. Consultar os encontros `REALIZADO` e `NAO_REALIZADO` dentro do escopo dos perfis acumulados do usuário e do tipo escolhido.
5. Visualizar uma página por registro, com frequência dos adolescentes (ou discípulos, na formação) quando houve discipulado, ou a justificativa quando não houve.
6. Acionar “Imprimir / salvar como PDF” e usar o diálogo nativo do navegador.

Fluxos alternativos:

- Usuário com perfil permitido, mas sem associação organizacional aplicável: retornar `404`.
- Escopo válido sem registro no período: retornar lista vazia e informar o estado na tela.
- Registros de não ocorrência do discipulado são exibidos com a justificativa, sem lista de frequência.

---

## UC007 - Consultar Meu Discipulado

Ator:
Discipulador ou Co-líder

Fluxo:

1. Acessar “Meu discipulado”.
2. Selecionar um período de até 24 meses.
3. Visualizar indicadores, visitantes, percentual de presença e evolução mensal do próprio grupo.

Fluxos alternativos:

- Sem associação de liderança, retornar `404`.
- Com mais de uma associação em dados legados, retornar `409`.

---

## UC008 - Transferir Adolescente

Ator:
Administrador ou Gerente (UI e API, escopo da gerência). Via API, também liderança de origem e destino (RN029).

Fluxo:

1. Em Adolescentes, abrir as ações da linha e escolher “Transferir” (visível para ADMIN e GERENTE).
2. Informar o discipulado de destino e a data de início (`POST /adolescentes/{id}/vinculos`).
3. Encerrar o vínculo anterior e criar o novo, preservando o histórico.

Fluxo alternativo:

- Sem permissão de alteração em origem ou destino: `403`.
- Gerente tenta transferir para discipulado de outra gerência: `403`.
- Mesmo discipulado ou `dataInicio` inválida: `409`.
- DISCIPULADOR/CO_LIDER: a UI omite “Transferir”; a API continua aceitando se o ator tiver `exigirAlteracao` em origem e destino.

---

## UC009 - Registrar chamada de liderança

Ator:
Administrador

Fluxo:

1. Acessar “Chamada de liderança”.
2. Selecionar a data (tipicamente sexta-feira).
3. Filtrar opcionalmente por sexo do discipulado ou buscar por nome do líder/grupo.
4. Marcar presença/ausência do discipulador e dos co-líderes por discipulado regular; salvar um card por vez (parcial) ou continuar depois. Discipulados de formação não entram na grade.
5. Opcionalmente informar observação geral e observação por discipulado.

Fluxo alternativo:

- Se o líder já tiver chamada salva no mesmo dia (outro grupo ou situação diferente), a API responde `409` com `conflitos`; o administrador confirma a atualização (`confirmarAtualizacao`) e a presença anterior nos demais discipulados do dia é removida (RN057).
- Discipulado inativo ou pessoa que não é líder atual do grupo: `400`.
- Usuário sem perfil ADMIN: `403`.
- Com alterações não salvas, trocar de seção pede “Descartar alterações?”; fechar a aba dispara `beforeunload`.

---

## UC010 - Consultar relatório de chamada de liderança

Ator:
Administrador

Fluxo:

1. Acessar relatórios de chamada de liderança.
2. Informar período (até 12 meses) e, opcionalmente, um discipulado.
3. Consultar o JSON ou exportar a planilha Excel.

Fluxo alternativo:

- Período inválido ou superior a 12 meses: `400`.
- `discipuladoId` inexistente: `404`.

---

## UC011 - Consultar desempenho dos discipulados

Ator:
Administrador ou Gerente

Fluxo:

1. Administrador abre Estrutura → aba “Desempenho dos discipulados”. Gerente abre “Minha gerência”, onde o desempenho aparece embutido abaixo do painel da gerência.
2. Informar período (até 24 meses) e aplicar o filtro.
3. Escolher o recorte (discipulado, sexo, faixa etária ou gerência) e, quando aplicável, o seletor do grupo.
4. Visualizar gráficos/tabelas de presentes e ausentes por mês e a evolução da quantidade de pessoas vinculadas.

Fluxo alternativo:

- Período ausente, invertido ou maior que 24 meses: `400`.
- Gerente sem gerência ativa: `404`; com mais de uma gerência ativa: `409`.
- Discipulador ou co-líder: `403`.
- Escopo sem discipulados regulares no período: lista vazia e mensagem informativa na tela.

---

## UC012 - Listar e filtrar fichas de família

Ator:
Administrador, Gerente, Discipulador ou Co-líder

Fluxo:

1. Abrir Cadastros → Famílias (`GET /familias`).
2. Opcionalmente informar `busca` (nome do adolescente ou do discipulado), `situacaoFicha`, `situacaoIgreja`, `situacaoPais`, `tipoDesafio` e/ou `situacaoIntervencao`.
3. A API aplica o escopo do perfil (RN051) e combina os filtros informados em **AND**.
4. Percorrer a página de resultados; abrir a ficha via `GET /adolescentes/{id}/familia` quando necessário.

Fluxo alternativo:

- Nenhum filtro: lista paginada de todo o escopo do usuário.
- Vários filtros ao mesmo tempo: só entram fichas que satisfazem todos; se a lista “sumir”, remova um filtro por vez.
- `tipoDesafio`: um valor por request (`FINANCEIRO`, `EMOCIONAL` ou `ESPIRITUAL`).
- `situacaoIntervencao=NAO_CONSTA`: intervenção nula, em branco ou equivalente a “Não consta” (comparação case-insensitive após trim); `REGISTRADA`: qualquer outro texto.

---

## UC013 - Anonimizar dados pessoais do adolescente

Ator:
Administrador

Fluxo:

1. Abrir Cadastros → Adolescentes e localizar o registro (incluindo inativos, se necessário).
2. Acionar “Excluir dados” (visível só para ADMIN e somente se `anonimizado` ainda for falso).
3. Confirmar no diálogo que a remoção de nome, contato e responsáveis é permanente e que o histórico de frequência permanece anonimizado.
4. A API executa `DELETE /adolescentes/{id}/dados-pessoais` (RN062) e a listagem passa a exibir “Adolescente anonimizado” com `ativo=false` e `anonimizado=true`.

Fluxo alternativo:

- Perfil sem ADMIN: a ação não aparece na UI; a API responde `403`.
- Adolescente inexistente: `404`.
- Já anonimizado: a UI omite a ação; repetir o `DELETE` mascara de novo os mesmos campos (idempotente na prática).
- Edição posterior: `PATCH /adolescentes/{id}` ainda é aceito pelo service se o ator tiver escopo de alteração; não há bloqueio por `anonimizado_em` (RN062).

---

## UC015 - Consultar listagem de discipulados no escritório

Ator:
Escritório (`ESCRITORIO_LISTAGEM_DISCIPULADO`)

Fluxo:

1. Autenticar com o perfil de escritório.
2. Abrir Estrutura e consultar os discipulados regulares.
3. Abrir um discipulado e ver quem faz parte do grupo em Adolescentes.

Fluxo alternativo:

- Discipulado de formação: o grupo não aparece na listagem; `GET /adolescentes?discipuladoId=` de formação responde `403`.
- Fichas de família, gráficos, chamadas, relatórios e qualquer escrita: a UI omite essas áreas e a API responde `403`.
- Perfil acumulado com outro papel: recebe também as visões desse outro papel (RN015).

---

## UC014 - Consultar auditoria

Ator:
Administrador

Fluxo:

1. Autenticar como `ADMIN` (access token JWT).
2. Chamar `GET /api/v1/auditoria` com paginação (`page`, `size`; padrão `0`/`20`, `size` máx. `100`).
3. Opcionalmente filtrar por `entidade` (ex.: `ENCONTRO`, `ADOLESCENTE`) e/ou `usuarioId`.
4. Interpretar cada item: `dataHora`, `usuarioId` (nulo em automações), `entidade`, `acao` e `detalhes` (objeto JSON ou `{ "texto": "..." }` quando o registro foi gravado como texto livre).

Fluxo alternativo:

- Perfil sem ADMIN: `403`.
- Sem filtros: página mais recente primeiro (ordenação fixa por `data_hora` DESC).
- UI: não há menu/tela de auditoria; use a API (curl, cliente HTTP) ou scripts. Catálogo de entidades/ações: [05-modelo-de-dados.md](05-modelo-de-dados.md#auditoria) e [08-api.md](08-api.md).

Exemplo:

```bash
curl -sS -H "Authorization: Bearer $TOKEN" \
  'http://localhost:8080/api/v1/auditoria?entidade=ADOLESCENTE&page=0&size=20'
```