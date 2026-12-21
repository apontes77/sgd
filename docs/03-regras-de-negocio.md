# Regras de Negócio

## Estrutura

RN001 - Um adolescente pertence a apenas um discipulado por vez.

RN002 - O histórico permanece associado ao discipulado original.

RN003 - Um discipulado possui exatamente um discipulador ativo.

RN004 - Um discipulado padrão pode possuir até dois co-líderes. Discipulado de formação não possui co-líder.

RN005 - Um discipulado padrão possui exatamente uma gerência (e, portanto, um gerente). Discipulado de formação não se atrela a gerência.

RN060 - Somente administradores podem excluir uma gerência (`DELETE /gerencias/{id}`). A exclusão é física e só é permitida quando a gerência não possui nenhum discipulado associado (ativos ou inativos). Caso contrário a API retorna `409` para que os discipulados sejam realocados ou desativados antes.

---

## Frequência

RN006 - A frequência é registrada por encontro.

RN007 - Um encontro pode ser realizado ou não realizado.

RN008 - O líder pode registrar presença.

RN009 - O co-líder pode registrar presença.

RN010 - Após o primeiro salvamento da chamada de um encontro realizado, a frequência pode ser alterada em até três horas a partir desse instante.

RN011 - Após três horas do primeiro salvamento da chamada, somente administradores podem alterar a frequência.

RN012 - O sistema deve registrar auditoria das alterações.

RN046 - Encontros com data de sexta-feira de discipulados padrão podem ser lançados (criação do encontro, primeiro salvamento da chamada ou marcação de não realizado) até o domingo subsequente às 23:59:59 no fuso `America/Sao_Paulo`. Após esse prazo, discipulador e co-líder não podem mais lançar aquela sexta; administradores podem. Discipulados de formação não têm esse prazo.

RN047 - Se, após o domingo subsequente, um discipulado padrão ativo não tiver chamada salva nem encontro não realizado para aquela sexta, o sistema registra automaticamente o encontro como `NAO_REALIZADO` com a justificativa `discipulador ou colider não registraram a frequência` e marca `fechamento_automatico`. Encontros `REALIZADO` sem chamada salva são convertidos para essa situação. Discipulados de formação não entram no fechamento automático.

RN054 - Discipulado de formação (`emFormacao`) não possui gerência nem co-líder. Os membros não são subdivididos por categoria (`DISCIPULO`, `VISITANTE`, `DISCIPULO_GOE`) nem por faixa etária: cadastro, listagem e chamada são uma lista simples de discípulos. Somente `ADMIN` (qualquer grupo) e o discipulador titular lançam frequência desses grupos. O perfil `GERENTE` não ganha acesso extra. Na UI, o menu “Frequência em formação” e a aba correspondente em Relatórios só aparecem para `ADMIN` ou para discipulador que lidera ao menos um grupo em formação (`GET /discipulados/liderados`).

RN052 - Administradores podem reverter um encontro de fechamento automático (`fechamento_automatico`) de `NAO_REALIZADO` para `REALIZADO` e lançar ou alterar a chamada a qualquer momento. O flag permanece verdadeiro após a correção, para que o sistema continue informando que o discipulador/co-líder não lançou a frequência no prazo.

RN053 - Somente administradores podem excluir um encontro (chamada, visitantes e o registro da data). A exclusão é auditada, libera o par discipulado+data para novo lançamento e não desfaz promoção automática de visitante (RN045) nem afastamento automático para GOE (RN043).

---

## Usuários

RN013 - Administradores criam usuários.

RN014 - Administradores gerenciam permissões. O `PATCH /usuarios/{id}` permite alterar nome, o conjunto de perfis e a flag `ativo` (nunca exclusão física).

RN015 - Um usuário pode acumular papéis e recebe a união das visões e permissões correspondentes a cada papel. Na edição, o ADMIN envia o conjunto completo de perfis desejado (substituição do conjunto, não incremento opaco).

RN063 - O perfil `ESCRITORIO_LISTAGEM_DISCIPULADO` consulta a listagem de todos os discipulados regulares e os membros desses grupos, em modo somente leitura. Não acessa discipulados de formação, fichas de família, painéis/gráficos, encontros/chamadas, relatórios, usuários nem alterações de cadastro. Combinado com outro perfil, prevalece a união da RN015.

Exemplo:

- Gerente
- Discipulador

---

## Adolescentes

RN016 - Discipuladores podem cadastrar, atualizar e inativar adolescentes somente no próprio discipulado.

RN017 - Co-líderes podem cadastrar, atualizar e inativar adolescentes somente no próprio discipulado.

RN050 - Gerentes podem cadastrar, atualizar, inativar e transferir adolescentes somente nos discipulados da própria gerência. O ADMIN mantém superacesso global.

RN018 - O histórico de adolescentes inativados deve ser preservado.

RN019 - A inativação de adolescente é exclusivamente manual (discipulador, co-líder, gerente ou ADMIN no respectivo escopo). Ausência ou tempo sem participação não inativam o cadastro automaticamente.

RN062 - Somente `ADMIN` pode anonimizar dados pessoais (`DELETE /adolescentes/{id}/dados-pessoais`). A operação mascara o nome para `Adolescente anonimizado`, zera telefone, Instagram, estrutura e motivo de afastamento, redefine a categoria para `DISCIPULO`, marca `ativo=false` e grava `anonimizado_em`. Preserva id, data de nascimento, consentimento, vínculos e frequências. Se existir ficha de família, todos os campos voltam para “Não consta”. Gera auditoria `ANONIMIZACAO_DADOS_PESSOAIS`. A ação é irreversível na aplicação. A UI omite “Excluir dados” quando já `anonimizado`; o `PATCH /adolescentes/{id}` **não** bloqueia edição pós-anonimização no service (GOE automático e promoção de visitante ao salvar chamada, e o `AfastamentoGoeAutomatico` na subida, ignoram anonimizados).

RN041 - No cadastro, o adolescente recebe obrigatoriamente uma categoria: `DISCIPULO`, `VISITANTE` ou `DISCIPULO_GOE`. A categoria é independente da flag de ativo/inativo. Discipulado de formação aceita somente `DISCIPULO` (RN054).

RN042 - A categoria `DISCIPULO_GOE` exige motivo do afastamento. Demais categorias não persistem motivo.

RN048 - Cada adolescente possui exatamente uma ficha de família obrigatória (1:1). Contatos familiares (responsáveis, telefones, endereço e demais dados pastorais da ficha) vivem na ficha; campos sem informação usam o texto “Não consta”. Na categoria `DISCIPULO_GOE`, o telefone do próprio adolescente continua obrigatório no cadastro do adolescente, salvo quando marcado explicitamente que não possui telefone (`naoPossuiTelefone`).

RN051 - Leitura e escrita da ficha de família estão disponíveis para ADMIN (qualquer registro), GERENTE (própria gerência), DISCIPULADOR e CO_LIDER (próprio discipulado). O perfil `ESCRITORIO_LISTAGEM_DISCIPULADO` não lê nem grava ficha de família (RN063). No cadastro do adolescente, `familia` no body é persistida quando informada; se omitida, ADMIN/GERENTE recebem erro e discipulador/co-líder recebem automaticamente a ficha com “Não consta”.

RN049 - A chamada obrigatória de um encontro inclui os adolescentes ativos na categoria `DISCIPULO`. Adolescentes ativos `VISITANTE` e `DISCIPULO_GOE` do discipulado aparecem em seção separada e só geram registro de frequência quando marcados como `PRESENTE`. Omitir ou desmarcar apaga o registro; não se lança `AUSENTE` para GOE ou visitante. Discípulos inativos com frequência já lançada no encontro continuam visíveis/editáveis como registro anterior. Em discipulado de formação a chamada é uma lista simples: todos os membros ativos entram como presença obrigatória (presente/ausente), sem seção de GOE ou visitantes (RN054).

RN043 - Quando um adolescente ativo na categoria `DISCIPULO` acumula ao menos quatro faltas (`AUSENTE`) em encontros `REALIZADO` do vínculo ativo cuja data está nas últimas seis semanas (42 dias corridos, timezone America/Sao_Paulo), o sistema muda a categoria para `DISCIPULO_GOE` ao salvar a chamada, sem confirmação. O motivo gravado é `Afastamento automático: quatro ou mais faltas nas últimas seis semanas.` A estrutura é limpa; o telefone permanece como estava. A mudança é unidirecional: editar ou excluir frequência depois não devolve a categoria. Discipulados de formação não aplicam essa regra (RN054). Quem já cumpre o critério na subida da aplicação é afastado na mesma hora.

RN044 - A listagem de adolescentes exibe três grupos (Discípulos, Visitantes e Discípulos GOE) por discipulado padrão. Gerente e Administrador selecionam o discipulado; Discipulador e Co-líder visualizam o próprio grupo. Discipulado de formação exibe uma listagem simples, sem essas subdivisões (RN054).

RN045 - Quando um adolescente ativo na categoria `VISITANTE` acumula ao menos três presenças (`PRESENTE`) em encontros `REALIZADO` cuja data está na janela de cinco semanas (35 dias corridos inclusivos) a partir do `dataInicio` do primeiro vínculo com discipulado, o sistema promove automaticamente a categoria para `DISCIPULO` e registra auditoria. A promoção ocorre ao salvar a chamada, sem confirmação do usuário, e é unidirecional (não rebaixa se a presença for editada depois). Ignora inativos, anonimizados e categorias `DISCIPULO`/`DISCIPULO_GOE`.

---

## Relatórios

RN020 - O sistema deve gerar relatórios em PDF.

RN021 - O sistema deve gerar relatórios em Excel.

RN022 - O sistema deve permitir impressão da chamada.

---

## Segurança

RN023 - Senhas nunca devem ser armazenadas em texto puro.

RN024 - Deve existir recuperação de senha.

RN025 - O sistema deve suportar OAuth2. Status: infraestrutura parcial — existem `OAuthIdentity`/`OAuthIdentityService` e provedores `GOOGLE`/`MICROSOFT`, mas `AuthController` só expõe login por e-mail/senha, refresh, logout, recuperação e `/eu`. Não há rotas HTTP de provedor OAuth.

RN026 - O sistema deve suportar login Google. Status: sem rota nem botão montado no login (componente `OAuthLoginButtons` existe e não é usado).

RN027 - O sistema deve suportar login Microsoft. Status: idem RN026.

---

## Liderança e indicadores

RN028 - Um usuário pode exercer liderança em no máximo um discipulado padrão (como discipulador ou co-líder) e em no máximo um discipulado de formação (somente como discipulador). O acúmulo de um grupo padrão e um de formação é permitido.

RN029 - Transferência via `POST /adolescentes/{id}/vinculos`: encerra o vínculo ativo e cria outro após `dataInicio` do vínculo atual. Autorização na API: `ADMIN` (global), `GERENTE` (origem e destino na própria gerência) ou liderança (`DISCIPULADOR`/`CO_LIDER`) de **origem e destino** (`EscopoOrganizacionalService.exigirAlteracao`). Na prática, líder só consegue mover entre grupos que já lidera (ex.: padrão + formação sob RN028). Na UI, “Transferir” aparece somente para ADMIN e GERENTE (`podeTransferir` em `AuthenticatedApp`); DISCIPULADOR/CO_LIDER usam a API se precisarem. A transferência **não** gera registro em `auditoria` hoje.

RN030 - Discipulador e co-líder podem consultar o histórico gráfico do próprio discipulado.

RN031 - O painel do discipulado considera somente o grupo no qual o usuário exerce liderança, independentemente de outros perfis acumulados.

RN061 - Administradores e gerentes consultam o desempenho dos discipulados regulares (`GET /painel/desempenho-discipulados`). O período exige `dataInicio` e `dataFim`, não pode ser invertido e não excede 24 meses. A resposta lista apenas discipulados com `emFormacao=false` (com gerência e discipulador). `ADMIN` vê todos; `GERENTE` somente os da própria gerência ativa (exige exatamente uma; zero → `404`, mais de uma → `409`). Para cada grupo, a API devolve séries mensais (`YYYY-MM`): (1) frequência agregada de encontros `REALIZADO` no período — `presentes` totais e por categoria (`DISCIPULO`, `VISITANTE`, `DISCIPULO_GOE`) mais `ausentes`; (2) quantidade de adolescentes com vínculo vigente no fim de cada mês (ou no `dataFim` quando o mês está truncado). Discipulados inativos sem frequência e com tamanho zero em todos os meses do período são omitidos. Ordenação: ativos primeiro, depois nome (case-insensitive) e id. Na UI, a aba “Desempenho dos discipulados” fica em Estrutura (ADMIN) e o mesmo componente aparece embutido em “Minha gerência” (GERENTE), com recortes por discipulado, sexo, faixa etária e gerência.

---

## Chamada de liderança

RN055 - Somente administradores consultam e salvam a chamada de liderança (`GET`/`PUT /chamadas-lideranca`). A chamada registra presença de discipuladores e co-líderes atuais dos discipulados ativos regulares, por data (uma chamada por data). O `GET` monta a grade excluindo discipulados com `emFormacao=true`. O `PUT` mescla itens de discipulados **ativos** enviados no payload e hoje não rejeita `emFormacao` se o id for enviado explicitamente; a UI não lista formação na grade — não use o endpoint para lançar presença de grupos em formação.

RN056 - O salvamento é parcial e mescla: o payload pode incluir um subconjunto de discipulados. Líderes omitidos no payload não são apagados se já tinham presença naquele discipulado; novas ou alteradas situações são aplicadas. Observação geral (até 1000 caracteres) e observação por discipulado (até 500) são opcionais.

RN057 - Cada pessoa (usuário) pode ter no máximo um lançamento de presença na mesma data, independentemente do discipulado. Duplicidade no mesmo payload retorna `409`. Se a pessoa já estiver salva em outro discipulado (ou no mesmo com situação diferente), o `PUT` retorna `409` com `conflitos` e só persiste após `confirmarAtualizacao: true`, que remove a presença anterior nos demais discipulados do dia.

RN058 - Administradores consultam o relatório de chamada de liderança (`GET /relatorios/chamadas-lideranca`) e exportam Excel (`GET /relatorios/chamadas-lideranca/export`). O período aceita de um dia a 12 meses e pode filtrar por `discipuladoId`.

---

## Relatório de frequência por período

RN032 - O relatório de frequência padrão (`emFormacao=false`) considera somente discipulados regulares: administradores consultam todos; gerentes consultam os das suas gerências ativas; discipuladores e co-líderes consultam os grupos em que exercem liderança. O relatório de frequência em formação (`emFormacao=true`) considera somente grupos de formação: administradores consultam todos; o discipulador titular consulta o próprio grupo. Gerentes e co-líderes não ganham escopo extra sobre formação (RN054).

RN033 - Usuários com perfis acumulados recebem a união dos escopos de relatório, e o perfil de administrador equivale ao acesso total.

RN034 - O relatório inclui encontros `REALIZADO` e `NAO_REALIZADO` do período (não realizados trazem justificativa). Frequências nominais consideram apenas registros efetivamente persistidos, preservando adolescentes transferidos ou inativados que constem na chamada histórica. O período pode representar um único dia e não pode exceder 12 meses.

RN035 - Cada encontro gera uma página independente, ordenada por data, gerência, discipulado e encontro, e pode ser impressa ou salva como PDF pelo diálogo nativo do navegador.

RN036 - Cada linha do relatório deve apresentar o nome e o telefone do adolescente, a data do encontro e a situação presente ou ausente.

---

## Encontros não realizados

RN037 - Administradores podem marcar um encontro como não realizado em qualquer discipulado ativo; o discipulador pode marcar essa situação e editar a justificativa somente no próprio discipulado. Apenas administradores podem reverter uma não realização para realizado. Gerentes e co-líderes não podem executar essas ações.

RN038 - Todo encontro não realizado deve possuir uma justificativa de até 500 caracteres, preservada no histórico e na auditoria.

RN039 - Gerentes consultam os encontros não realizados e suas justificativas somente nos discipulados da própria gerência; essas ocorrências não compõem os indicadores dos painéis. Os relatórios de frequência por período e diário incluem encontros `NAO_REALIZADO` com justificativa (RN034). O painel administrativo (`GET /painel/admin`) e o painel da gerência (`GET /painel/gerencia`) listam apenas gerências ativas e expõem o nome do discipulador em cada indicador de discipulado do painel da gerência.

RN040 - Um discipulado possui no máximo um encontro por data, independentemente da situação. Não é possível registrar chamada ou visitantes em encontro não realizado.

RN059 - Um encontro pode armazenar uma observação opcional de até 500 caracteres (texto livre sobre o encontro, distinta da justificativa de não realização). A observação é criada/alterada via `PATCH /encontros/{id}` por quem já pode alterar o encontro; string vazia ou só espaços é persistida como nula. Alterações entram na auditoria do encontro.
