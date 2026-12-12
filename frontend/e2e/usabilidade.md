# Plano de cenários Playwright — usabilidade

Aceite da branch `cursor/usabilidade-e2e-f742`. Os testes descrevem o que o usuário final deve ver depois das melhorias. Ainda não há runner Playwright no repositório: este arquivo é o plano, não a suíte executável.

Rotas atuais permanecem (`/app/frequencia`, `/app/visao-executiva`, etc.). O que muda é rótulo, confirmação, feedback e busca.

## Como a suíte deve nascer

Ferramenta: `@playwright/test` no `frontend/`, projeto Chromium, viewport mobile `390x844` e desktop `1280x800`.

```bash
# a partir de frontend/, com a API de teste no ar (H2 ou Postgres descartável — nunca o banco do Render)
pnpm exec playwright test e2e
```

Pré-condição de cada teste:

1. API sobe limpa (sem dado de produção).
2. `page.clock` fixa `America/Sao_Paulo` quando o cenário depende de sexta, domingo ou janela de 3 horas.
3. Login pela UI (`E-mail`, `Senha`, botão `Entrar no SGD`), salvo o cenário de sessão expirada.
4. Três usuários de apoio: `admin`, `discipulador` (um grupo padrão com vários adolescentes) e `gerente`.

Seletores: papel e nome acessível (`getByRole`). Texto novo esperado está entre aspas nos cenários. Texto que deve sumir também está explícito.

## 1. Chamada não salva

Arquivo sugerido: `e2e/chamada-nao-salva.spec.ts`.

| Cenário                          | Papel        | Passos                                                             | Esperado                                                                                                                          |
| -------------------------------- | ------------ | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Trocar a data pede confirmação   | discipulador | Abrir Registrar frequência, marcar um presente, mudar o campo Data | Diálogo pergunta se descarta as alterações. Cancelar mantém a data e a marcação. Confirmar carrega a outra data e a marcação some |
| Trocar de seção pede confirmação | discipulador | Com a chamada suja, acionar Adolescentes no menu                   | O mesmo diálogo. Cancelar permanece em `/app/frequencia`. Confirmar navega                                                        |
| Fechar a aba avisa o navegador   | discipulador | Com a chamada suja, `page.close` / `beforeunload`                  | O browser dispara `beforeunload`. Com a chamada salva, não dispara                                                                |
| Chamada de liderança             | admin        | Alterar uma situação em Chamada de liderança e ir para Relatórios  | O mesmo diálogo de descarte                                                                                                       |

A frase “Há alterações ainda não salvas.” continua visível junto do botão Salvar enquanto `alterado` for verdadeiro.

## 2. Sessão expirada

Arquivo sugerido: `e2e/sessao-expirada.spec.ts`.

| Cenário                      | Passos                                                                                     | Esperado                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| Refresh recusado             | Logado, interceptar a próxima renovação de token com 401 e disparar um request autenticado | Volta para o login e o alerta diz “Sua sessão expirou. Entre de novo.”      |
| Login seguinte limpa o aviso | Nesse login, focar o e-mail ou enviar o formulário                                         | O alerta de sessão some. Um erro de senha errada não reaproveita essa frase |

## 3. Vocabulário e atalho da semana

Arquivo sugerido: `e2e/navegacao.spec.ts`.

| Cenário                        | Viewport | Esperado                                                                                                                                     |
| ------------------------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Login                          | desktop  | some “Indicadores em tempo real”. O texto ao lado do formulário fala em registrar a frequência do grupo                                      |
| Menu do discipulador           | desktop  | Grupo “Início” (não “Dashboards & BI”). Item “Meu grupo” ou “Meu discipulado” continua. Item de operação visível como “Registrar frequência” |
| Menu do admin                  | desktop  | “Visão geral” no lugar de “Visão executiva”. Rota segue `/app/visao-executiva`                                                               |
| Barra inferior do admin        | mobile   | Frequência está entre os quatro atalhos, sem abrir “Mais”                                                                                    |
| Barra inferior do discipulador | mobile   | “Registrar frequência” está nos atalhos principais                                                                                           |

## 4. O que aconteceu depois de salvar

Arquivo sugerido: `e2e/feedback-chamada.spec.ts`.

A API hoje devolve só a lista de frequências no `PUT`. O teste olha a mensagem na tela, não o JSON.

| Cenário           | Relógio                       | Preparo                                                                         | Esperado junto do Salvar                                                                            |
| ----------------- | ----------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| GOE automático    | uma sexta dentro do prazo     | Discípulo com três `AUSENTE` nas últimas seis semanas. Salvar a quarta ausência | “{nome} foi para GOE por quatro ausências.” O nome deixa de aparecer entre os discípulos da chamada |
| Prazo encerrado   | segunda depois da sexta       | Discipulador abre essa sexta sem encontro                                       | Alerta de prazo no conteúdo. O botão de lançar não fica disponível                                  |
| Janela de 3 horas | 4 horas após `chamadaSalvaEm` | Chamada já salva                                                                | Junto do Salvar: até que horário dava para corrigir, e que só um administrador altera agora         |
| Dentro da janela  | 1 hora após salvar            | Discipulador                                                                    | Dá para corrigir e o texto diz até que horas                                                        |

## 5. Achar pessoa, vazio com próximo passo, transferir

Arquivo sugerido: `e2e/listas.spec.ts`.

| Cenário                              | Papel                          | Passos                                                                           | Esperado                                                                                              |
| ------------------------------------ | ------------------------------ | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Busca na chamada                     | discipulador                   | Grupo com 8 ou mais nomes. Digitar parte de um nome no campo de busca da chamada | Só as linhas que contêm o texto. Limpar a busca devolve a lista                                       |
| Busca em Adolescentes                | admin                          | Mesmo campo na listagem do discipulado                                           | Filtra discípulos, visitantes e GOE                                                                   |
| Vazio com ação                       | admin                          | Discipulado sem adolescentes                                                     | Empty state “Nenhum discípulo neste discipulado.” e botão “Cadastrar discípulo” que abre o formulário |
| Transferir visível                   | admin e gerente                | Abrir ações da linha de um discípulo                                             | “Transferir” abre o diálogo com destino e data de início                                              |
| Transferir oculto para quem não pode | discipulador de um único grupo | Ações da linha                                                                   | “Transferir” não aparece                                                                              |

## 6. Confirmação no lugar do botão

Arquivo sugerido: `e2e/feedback-salvar.spec.ts`. Viewport mobile, chamada com lista longa o bastante para o topo sair da dobra.

| Cenário                 | Passos                           | Esperado                                                                                                                             |
| ----------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Sucesso junto do Salvar | Rolar até o fim, salvar          | “Frequência salva.” está visível sem `scrollIntoView` no topo da página. O alerta antigo só no topo deixa de ser a única confirmação |
| Erro junto do Salvar    | Forçar falha no `PUT` da chamada | A mensagem de erro fica visível ao lado do botão, não só acima da dobra                                                              |

## Fora deste plano

Não cobrir OAuth, Dependabot nem pagamento. Não apontar o Playwright para o Postgres do Render. Os testes Vitest atuais continuam no `pnpm test`; esta suíte é o fluxo no browser.
