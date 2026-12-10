# Segurança e vulnerabilidades

Este documento descreve como o SGD trata vulnerabilidades em dependências e no código, e como receber avisos por e-mail (conta GitHub).

## O que já está ativo no GitHub (`apontes77/sgd`)

| Recurso | Estado |
| --- | --- |
| Repositório público | Sim |
| Dependency graph | Sim (manifestos: `backend/pom.xml`, `frontend/pnpm-lock.yaml`, raiz `pnpm-lock.yaml`) |
| Dependabot alerts | Ligado (`hasVulnerabilityAlertsEnabled`) |
| Code scanning (CodeQL) | **Default setup** do GitHub (Java/Kotlin, JavaScript/TypeScript, Python em scripts, Actions) |
| `dependabot.yml` | Configurado neste repositório (atualizações semanais Maven + npm) |
| Submissão Maven (transitivas) | Workflow [dependency-graph.yml](../.github/workflows/dependency-graph.yml) em push na `main` |
| SECURITY.md | [../SECURITY.md](../SECURITY.md) |
| SonarQube Cloud | Integração no repositório (qualidade/cobertura; complementar ao Dependabot) |

### Lacuna que o workflow Maven corrige

Sem submissão do resultado do Maven, o dependency graph enxerga sobretudo **dependências diretas** declaradas no `pom.xml`. CVEs em bibliotecas **transitivas** do Spring costumam ficar de fora. O action `maven-dependency-submission-action` envia a árvore resolvida após cada push na `main`, alinhado ao que o Dependabot usa para alertas.

O frontend já é bem coberto pelo `frontend/pnpm-lock.yaml` (diretas e transitivas).

## E-mail só para você (conta GitHub)

Não há workflow com SMTP neste repositório. Os avisos vêm das notificações do GitHub:

1. [Configurações da conta → Notifications](https://github.com/settings/notifications)
2. Garantir e-mail verificado em [Emails](https://github.com/settings/emails)
3. Ligar notificação por **e-mail** para:
   - **Dependabot alerts** (dependências)
   - **Code scanning alerts** (CodeQL)
4. Evitar depender de digest semanal se o objetivo é “só quando surgir algo novo”

Silêncio = nenhum alerta novo; e-mail = abrir a aba **Security** do repositório e tratar o item.

## Fluxo de tratamento

1. Abrir o alerta em [github.com/apontes77/sgd/security](https://github.com/apontes77/sgd/security).
2. **Dependabot**: aceitar PR de security update quando existir, ou bump manual no `pom.xml` / lockfile.
3. Rodar o gate local (ou confiar no CI): backend `mvn verify`, frontend `pnpm test` / `lint` / `build` (ver skill `build-quality`).
4. Ao dispensar um alerta, registrar motivo (falso positivo, não alcançável com evidência, risco aceito temporariamente).

Prioridade sugerida: **Critical/High** em dependência direta ou transitiva sem mitigação documentada; demais no ciclo de manutenção.

## CodeQL no repositório

A análise estática de código é feita pelo **Default setup** do GitHub (workflow dinâmico `CodeQL`), não por um arquivo versionado em `.github/workflows/`. Para mudar linguagens ou exclusões, use **Settings → Code security → Code scanning → CodeQL** e ajuste a configuração; ou migre para “Advanced setup” e versione um workflow próprio.

## Fora do escopo atual

- Scan diário com e-mail SMTP (redundante com notificações do GitHub para um único destinatário).
- ASPM comercial (ex.: Apiiro) para escala maior que este monorepo.
- SpotBugs/PMD no CI: qualidade de código Java, não substituto de CVE em bibliotecas.