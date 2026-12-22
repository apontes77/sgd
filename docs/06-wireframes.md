# Wireframes

Navegação autenticada: rotas `/app/{seção}` (`frontend/src/app/appNavigation.ts`). Papéis acumulados recebem a união dos itens. Grupos do menu: **Início → Cadastros → Operações → Relatórios**.

## Mapa de navegação (UI atual)

| Seção (rótulo na UI) | Rota | Quem vê |
| --- | --- | --- |
| Visão geral | `/app/visao-executiva` | ADMIN, GERENTE |
| Painel | `/app/painel` | ADMIN |
| Minha gerência | `/app/minha-gerencia` | GERENTE |
| Meu discipulado | `/app/meu-discipulado` | DISCIPULADOR, CO_LIDER |
| Estrutura | `/app/estrutura` | ADMIN (gestão); ESCRITORIO_LISTAGEM_DISCIPULADO (somente leitura dos regulares) |
| Usuários | `/app/usuarios` | ADMIN |
| Adolescentes | `/app/adolescentes` | ADMIN, GERENTE, DISCIPULADOR, CO_LIDER e ESCRITORIO_LISTAGEM_DISCIPULADO (`?discipuladoId=` opcional) |
| Famílias | `/app/familias` | ADMIN, GERENTE, DISCIPULADOR, CO_LIDER |
| Encontros e frequência (ADMIN) / Registrar frequência (líderes) | `/app/frequencia` | ADMIN, DISCIPULADOR, CO_LIDER |
| Frequência em formação | `/app/frequencia-formacao` | ADMIN; DISCIPULADOR se lidera ≥1 grupo `emFormacao` |
| Chamada de liderança | `/app/chamada-lideranca` | ADMIN |
| Relatórios | `/app/relatorios` | ADMIN, GERENTE, DISCIPULADOR, CO_LIDER (abas internas variam por perfil) |

Público (sem sessão): `/` (login e-mail/senha), `/esqueci-senha`, `/redefinir-senha`. Botões OAuth existem no código (`OAuthLoginButtons`) mas **não** estão montados no login (RN025–RN027). Se o refresh falha, o login exibe “Sua sessão expirou. Entre de novo.” (evento `sgd:session-expired`).

Barra inferior (mobile): atalho de frequência fica entre os quatro principais (junto de Visão geral/Início, Adolescentes e Relatórios), sem exigir “Mais”.

---

## Meu discipulado

+---------------------+
| Período: início/fim |
+---------------------+

+---------------------+
| KPIs                 |
| Encontros            |
| Presentes/Ausentes   |
| Visitantes/Presença  |
+---------------------+

+---------------------+
| Evolução Mensal     |
+---------------------+

+---------------------+
| Tabela acessível    |
| do histórico        |
+---------------------+

Discipulador e co-líder acessam a mesma visão do próprio grupo. Usuários com papéis acumulados mantêm também seus demais painéis: gerente vê “Minha gerência” e administrador vê “Painel”.

Na área de adolescentes, discipulador e co-líder visualizam somente o próprio grupo nos seletores. Há busca local por nome. Listagem vazia oferece “Cadastrar discípulo” quando o ator pode cadastrar. A ação **Transferir** aparece para ADMIN e GERENTE (`podeTransferir` ligado em `AuthenticatedApp`); DISCIPULADOR/CO_LIDER não veem o botão (a API ainda aceita transferência se o líder tiver `exigirAlteracao` em origem e destino — RN029). A ficha de família (menu Famílias e cadastro do adolescente) está disponível para ADMIN, GERENTE, DISCIPULADOR e CO_LIDER no respectivo escopo. O perfil de escritório lista discipulados e membros sem abrir a ficha. ADMIN vê **Excluir dados** (anonimização) enquanto `anonimizado` for falso.

---

## Dashboard Gerente

+---------------------+
| Média da Gerência   |
+---------------------+

+---------------------+
| Discipulados        |
+---------------------+

+---------------------+
| Evolução Trimestral |
+---------------------+

+---------------------+
| Desempenho dos      |
| discipulados        |
| (embutido)          |
+---------------------+

Abaixo do painel da gerência, a UI embute o mesmo componente de desempenho usado em Estrutura (RN061).

---

## Dashboard Admin

+---------------------+
| Total Igreja        |
+---------------------+

+---------------------+
| Por Gerência        |
+---------------------+

+---------------------+
| Masculino/Feminino  |
+---------------------+

---

## Visão geral

ADMIN e GERENTE. Título na UI: “Visão geral” (rota permanece `/app/visao-executiva`). KPIs consolidados com atalho para o detalhe (`Painel` ou `Minha gerência`).

---

## Estrutura (ADMIN)

Abas:

1. Gerências
2. Discipulados (regulares)
3. Discipulados de formação (sem gerência/co-líder no formulário)
4. Desempenho dos discipulados — período, recortes (discipulado/sexo/faixa/gerência), gráficos e tabelas (RN061)

---

## Operações e cadastros (resumo)

- **Frequência**: encontros e chamada de adolescentes; em formação usa a mesma tela com `emFormacao`. Busca por nome na lista. Sucesso/erro e aviso de janela de 3h ficam junto do botão Salvar. Se alguém virar GOE no `PUT`, a mensagem inclui “{nome} foi para GOE por quatro ausências.” e o nome deixa a lista de discípulos (passa a GOE/opt-in).
- **Chamada suja**: trocar data, discipulado ou seção com alterações não salvas abre “Descartar alterações?”; `beforeunload` ao fechar a aba. O mesmo vale para chamada de liderança.
- **Chamada de liderança**: grade ADMIN por data; formação fora da lista (RN055); busca por nome do líder/grupo.
- **Famílias**: listagem filtrável (UC012) e edição da ficha no escopo.
- **Relatórios**: abas Frequência, Formação (quando elegível), Adolescentes (ADMIN) e Liderança (ADMIN).
- **Auditoria**: sem item de menu; consulta só via `GET /api/v1/auditoria` (UC014).
- **Aceite e2e**: plano Playwright em `frontend/e2e/usabilidade.md` (ainda sem runner no repositório).
