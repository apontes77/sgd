# Product Backlog

Legenda de status (verificado no código/UI): **feito**, **parcial**, **aberto**.

## Sprint 1

- Login — **feito**
- Recuperação de senha — **feito**
- OAuth Google — **parcial** (entidade/`OAuthIdentityService` + enum; sem rotas HTTP em `AuthController`; botões UI não montados)
- OAuth Microsoft — **parcial** (idem)

---

## Sprint 2

- Gestão de usuários — **feito**
- Gestão de gerências — **feito**
- Gestão de discipulados (regulares e formação) — **feito**

---

## Sprint 3

- Cadastro de adolescentes — **feito**
- Inativação manual (RN019) — **feito** (job automático por ausência removido)
- Histórico de vínculos — **feito**
- Ficha de família + filtros (UC012) — **feito**
- Anonimização de dados pessoais (RN062 / UC013) — **feito**

---

## Sprint 4

- Registro de encontros — **feito**
- Registro de frequência (padrão e formação) — **feito**
- Auditoria — **parcial** (API `GET /auditoria` + gravação nos fluxos listados no modelo; **sem** UI; UC014)
- Chamada de liderança (RN055–RN058) — **feito**

---

## Sprint 5

- Dashboard líder (“Meu discipulado”) — **feito**
- Dashboard gerente (+ desempenho embutido) — **feito**
- Dashboard administrador + visão executiva — **feito**
- Desempenho dos discipulados (RN061) — **feito**

### Divergências / follow-ups de produto

- Transferência de adolescente (RN029): UI **feita** para ADMIN/GERENTE; API ainda aceita liderança com `exigirAlteracao` em origem e destino (sem botão na UI). Follow-up: restringir a API aos mesmos papéis da UI, se o produto quiser. A transferência **não** gera registro em `auditoria` hoje.
- Usabilidade da chamada (descarte, sessão expirada, busca, feedback de GOE/janela) — **feito** na UI; plano Playwright em `frontend/e2e/usabilidade.md` ainda **sem** runner.
- Auditoria UI — **aberto** (consulta só via API; ver UC014).
- Associação única de liderança (RN028) — **feito** no backend (`exigirLiderancaLivre`); a UI só mostra o erro da API quando há conflito legado.
- Escopo de adolescentes para discipulador/co-líder — **feito** (seletores e API).

---

## Sprint 6

- Relatórios PDF/impressão — **feito** (impressão nativa do navegador)
- Relatórios Excel — **feito** (frequência e chamada de liderança)

---

## Sprint 7

- Aniversariantes (módulo dedicado) — **aberto** (hoje só coluna de aniversário na listagem)
- Melhorias gerais — **aberto**
