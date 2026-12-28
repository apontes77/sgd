# Glossário

## Discipulado

Grupo de adolescentes liderado por um discipulador.

## Estrutura

Tela de gerências e discipulados. ADMIN gerencia; o perfil de escritório (`ESCRITORIO_LISTAGEM_DISCIPULADO`) só lista discipulados regulares e membros (RN063 / UC015). A aba “Desempenho dos discipulados” é só ADMIN/GERENTE. Clicar no nome de um discipulado abre Adolescentes já filtrado (`/app/adolescentes?discipuladoId=`).

## Desempenho dos discipulados

Indicador mensal de presença (encontros realizados) e tamanho do grupo (vínculos vigentes) para discipulados regulares. Disponível para ADMIN (Estrutura) e GERENTE (embutido em Minha gerência). Não inclui discipulados de formação.

## Escritório (listagem de discipulado)

Perfil `ESCRITORIO_LISTAGEM_DISCIPULADO`: consulta somente leitura de discipulados regulares e seus membros. Sem formação, fichas de família, painéis, chamadas, relatórios, usuários ou alterações de cadastro (RN063).

## Discipulador

Líder titular de um discipulado. Pode acumular no máximo um discipulado padrão e um de formação; não pode liderar dois grupos do mesmo tipo ao mesmo tempo.

## Co-líder

Pessoa que auxilia o discipulador em um discipulado padrão e possui a mesma visão histórica do grupo. Não existe co-líder em discipulado de formação. Um usuário não pode co-liderar (nem liderar) outro discipulado padrão simultaneamente.

## Gerência

Conjunto de discipulados supervisionados por um gerente.

## Gerente

Usuário responsável por acompanhar discipulados específicos.

## Administrador

Usuário com acesso global ao sistema.

## Adolescente

Participante vinculado a um discipulado. Possui uma categoria de acompanhamento: Discípulo, Visitante ou Discípulo GOE. O campo opcional `estrutura` (texto livre) aparece no cadastro para Discípulo, Visitante e formação; não é exibido para Discípulo GOE.

## Discípulo

Categoria do adolescente que já possui presença com alguma constância no discipulado.

## Visitante (categoria)

Categoria do adolescente que começou a frequentar o discipulado e foi cadastrado com vínculo. Diferente da contagem de visitantes do encontro. Com três presenças em encontros realizados na janela de 35 dias a partir do início do primeiro vínculo, o sistema promove automaticamente para Discípulo.

## Discípulo GOE

Categoria do adolescente que frequentou o discipulado com alguma constância e se afastou. O motivo do afastamento é obrigatório. Com pelo menos quatro faltas em encontros realizados nas últimas seis semanas, o sistema muda o Discípulo para esta categoria automaticamente, com motivo fixo, sem confirmação da liderança.

## Encontro

Reunião de um discipulado em determinada data. Pode ser realizado ou não realizado; admite justificativa (obrigatória se não realizado) e observação opcional.

## Frequência

Registro de presença de um adolescente em um encontro.

## Chamada de liderança

Registro administrativo (somente ADMIN) da presença de discipuladores e co-líderes por discipulado regular em uma data. Independente da chamada de adolescentes do encontro. Aceita salvamento parcial e no máximo um lançamento por pessoa no mesmo dia. Discipulados de formação ficam fora da grade.

## Observação (encontro)

Texto livre opcional (até 500 caracteres) associado ao encontro, distinto da justificativa de não realização. Usado para registrar ocorrências da chamada ou contexto pastoral do encontro.

## Visitante (encontro)

Quantidade de pessoas presentes em um encontro sem vínculo cadastrado ao discipulado. Contabilização agregada por encontro, distinta da categoria Visitante do adolescente.

## Inativação

Situação de um adolescente cujo cadastro foi desativado manualmente (`ativo=false`). Independente da categoria (incluindo Discípulo GOE). O histórico de frequência e o vínculo são preservados; inativos não entram na listagem nem na chamada padrão. Não é exclusão física nem anonimização.

## Anonimização

Remoção dos dados pessoais diretos do adolescente (e da ficha de família) a pedido de exclusão, preservando o histórico agregado de frequência sob o rótulo “Adolescente anonimizado” (RN062). Somente ADMIN. Irreversível na aplicação.

## Auditoria

Registro append-only de eventos relevantes (`entidade`, `acao`, `detalhes`, autor opcional e instante). Consultável só por ADMIN via `GET /auditoria` (UC014). Não há tela no frontend nesta versão.
