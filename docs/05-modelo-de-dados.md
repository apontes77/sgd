# Modelo Conceitual

## Diagrama Entidade-Relacionamento (DER)

```mermaid
erDiagram
    USUARIO {
        bigint id PK
        string nome
        string email UK
        string senha_hash
        boolean ativo
    }
    PERFIL {
        string codigo PK
    }
    USUARIO_PERFIL {
        bigint usuario_id PK, FK
        string perfil_codigo PK, FK
    }
    GERENCIA {
        bigint id PK
        string nome
        bigint gerente_id FK
    }
    DISCIPULADO {
        bigint id PK
        string nome
        string sexo
        bigint gerencia_id FK
        bigint discipulador_id FK
        boolean em_formacao
    }
    DISCIPULADO_CO_LIDER {
        bigint discipulado_id PK, FK
        bigint usuario_id PK, FK
    }
    ADOLESCENTE {
        bigint id PK
        string nome
        date data_nascimento
        string telefone
        string instagram
        string categoria
        string estrutura
        string motivo_afastamento
        boolean ativo
        datetime anonimizado_em
    }
    FICHA_FAMILIA {
        bigint id PK
        bigint adolescente_id UK, FK
        string situacao_igreja
        string situacao_pais
        boolean desafio_financeiro
        boolean desafio_emocional
        boolean desafio_espiritual
        string intervencao
    }
    FICHA_FAMILIA_RESPONSAVEL {
        bigint id PK
        bigint ficha_id FK
        int ordem
        string nome
        string parentesco
        string telefone
    }
    VINCULO_ADOLESCENTE_DISCIPULADO {
        bigint id PK
        bigint adolescente_id FK
        bigint discipulado_id FK
        date data_inicio
        date data_fim
        boolean ativo
    }
    ENCONTRO {
        bigint id PK
        bigint discipulado_id FK
        date data
        string status
        string justificativa
        string observacao
        datetime chamada_salva_em
        boolean fechamento_automatico
    }
    FREQUENCIA {
        bigint id PK
        bigint encontro_id FK
        bigint adolescente_id FK
        string status
    }
    VISITANTE {
        bigint id PK
        bigint encontro_id FK
        int quantidade
    }
    CHAMADA_LIDERANCA {
        bigint id PK
        date data UK
        string observacao_geral
        datetime criado_em
        datetime atualizado_em
    }
    CHAMADA_LIDERANCA_DISCIPULADO {
        bigint id PK
        bigint chamada_id FK
        bigint discipulado_id FK
        string observacao
    }
    PRESENCA_LIDERANCA {
        bigint id PK
        bigint item_id FK
        bigint usuario_id FK
        string papel
        string situacao
    }
    AUDITORIA {
        bigint id PK
        bigint usuario_id FK
        datetime data_hora
        string entidade
        string acao
        text detalhes
    }

    USUARIO ||--o{ USUARIO_PERFIL : possui
    PERFIL ||--o{ USUARIO_PERFIL : classifica
    USUARIO ||--o{ GERENCIA : gerencia
    GERENCIA |o--o{ DISCIPULADO : agrupa
    USUARIO ||--o{ DISCIPULADO : discipula
    DISCIPULADO ||--o{ DISCIPULADO_CO_LIDER : possui
    USUARIO o|--o{ DISCIPULADO_CO_LIDER : atua_como
    ADOLESCENTE ||--o{ VINCULO_ADOLESCENTE_DISCIPULADO : possui_historico
    DISCIPULADO ||--o{ VINCULO_ADOLESCENTE_DISCIPULADO : recebe
    ADOLESCENTE ||--|| FICHA_FAMILIA : possui
    FICHA_FAMILIA ||--|{ FICHA_FAMILIA_RESPONSAVEL : contem
    DISCIPULADO ||--o{ ENCONTRO : realiza
    ENCONTRO ||--o{ FREQUENCIA : registra
    ADOLESCENTE ||--o{ FREQUENCIA : tem
    ENCONTRO ||--o{ VISITANTE : contabiliza
    CHAMADA_LIDERANCA ||--o{ CHAMADA_LIDERANCA_DISCIPULADO : inclui
    DISCIPULADO ||--o{ CHAMADA_LIDERANCA_DISCIPULADO : participa
    CHAMADA_LIDERANCA_DISCIPULADO ||--o{ PRESENCA_LIDERANCA : registra
    USUARIO ||--o{ PRESENCA_LIDERANCA : comparece
    USUARIO ||--o{ AUDITORIA : realiza
```

## Restrições do modelo

- `PERFIL.codigo` aceita `ADMIN`, `GERENTE`, `DISCIPULADOR`, `CO_LIDER` e `ESCRITORIO_LISTAGEM_DISCIPULADO`. A tabela `USUARIO_PERFIL` permite que um usuário acumule papéis. O código do perfil de escritório cabe em `VARCHAR(40)`.
- Cada `GERENCIA` possui um gerente. `DISCIPULADO` padrão pertence a uma única gerência; `DISCIPULADO` de formação (`em_formacao`) não possui `gerencia_id`.
- Cada `DISCIPULADO` possui exatamente um `discipulador_id` ativo. `DISCIPULADO_CO_LIDER` admite, no máximo, dois co-líderes por discipulado padrão e nenhum em discipulado de formação.
- Um mesmo `USUARIO` pode aparecer como discipulador ou co-líder em no máximo um `DISCIPULADO` padrão, e como discipulador em no máximo um `DISCIPULADO` de formação. O acúmulo de um grupo de cada tipo é permitido.
- `VINCULO_ADOLESCENTE_DISCIPULADO` preserva o histórico. Deve existir somente um vínculo ativo por adolescente; o vínculo do período do encontro mantém o histórico associado ao discipulado correto.
- Cada `ADOLESCENTE` possui exatamente uma `FICHA_FAMILIA` (1:1), com dois responsáveis (ordens 1 e 2).
- Deve haver, no máximo, um `ENCONTRO` para cada par (`discipulado_id`, `data`) e uma `FREQUENCIA` para cada par (`encontro_id`, `adolescente_id`). O status do encontro é `REALIZADO` ou `NAO_REALIZADO`; encontros não realizados exigem `justificativa` e encontros realizados mantêm esse campo nulo. `observacao` é texto livre opcional (até 500 caracteres), independente da situação. `chamada_salva_em` registra o instante do primeiro salvamento da chamada e ancora a janela de edição de três horas. `fechamento_automatico` indica que o encontro veio do job de prazo (RN047) e permanece após correção administrativa (RN052).
- Eventos relevantes geram `AUDITORIA` (`entidade` + `acao` + `detalhes`). `usuario_id` pode ser nulo em automações (fechamento de prazo, GOE na subida). A exclusão administrativa do encontro (RN053) grava `ENCONTRO`/`EXCLUIR`. Transferência de adolescente, CRUD de estrutura/família e chamada de liderança **não** gravam auditoria hoje.
- Há no máximo uma `CHAMADA_LIDERANCA` por `data`. Cada par (`chamada_id`, `discipulado_id`) é único. `PRESENCA_LIDERANCA.papel` é `DISCIPULADOR` ou `CO_LIDER`; `situacao` é `PRESENTE` ou `AUSENTE`. A regra de negócio exige no máximo um lançamento por usuário na mesma data (RN057), validada na aplicação. A grade operacional lista somente discipulados ativos regulares (RN055).
- O painel de desempenho dos discipulados (RN061) não possui tabelas próprias: agrega `ENCONTRO`/`FREQUENCIA` (encontros `REALIZADO`) e `VINCULO_ADOLESCENTE_DISCIPULADO` vigentes por mês, somente para discipulados regulares.
- Anonimização (RN062): `ADOLESCENTE.anonimizado_em` marca o registro; nome vira `Adolescente anonimizado`; telefone/Instagram/estrutura/motivo são nulos; categoria volta a `DISCIPULO` e `ativo=false`. `data_nascimento` e `consentimento_em` permanecem. A `FICHA_FAMILIA` associada, se existir, é reescrita com “Não consta”. Frequências e vínculos não são apagados.

## Entidades Principais

### Usuario

- id
- nome
- email
- senha
- ativo

### Perfil

- ADMIN
- GERENTE
- DISCIPULADOR
- CO_LIDER
- ESCRITORIO_LISTAGEM_DISCIPULADO

### Gerencia

- id
- nome

### Discipulado

- id
- nome
- sexo
- faixa_etaria
- gerencia_id
- discipulador_id (resposta da API também inclui `discipuladorNome`)
- em_formacao

### Adolescente

- id
- nome
- data_nascimento
- telefone
- instagram
- categoria (`DISCIPULO`, `VISITANTE`, `DISCIPULO_GOE`)
- estrutura (zerada no afastamento automático para GOE, RN043)
- motivo_afastamento (obrigatório quando categoria = `DISCIPULO_GOE`; no automático: `Afastamento automático: quatro ou mais faltas nas últimas seis semanas.`)
- consentimento_em
- ativo
- anonimizado_em (nulo até `DELETE .../dados-pessoais`; resposta API expõe `anonimizado`)
- auditoria de afastamento automático: ação `AFASTAR_GOE_AUTOMATICO` (ator nulo quando dispara na subida da API)
- auditoria de anonimização: ação `ANONIMIZACAO_DADOS_PESSOAIS` (ADMIN)

### Ficha de família

- id
- adolescente_id (UK, 1:1)
- endereço (cep, rua, número, complemento, bairro, cidade)
- situacao_igreja / situacao_pais
- conhecendo a família (inclui flags `desafio_financeiro`, `desafio_emocional`, `desafio_espiritual`)
- intervenção e observações (texto “Não consta” quando vazio)
- dois responsáveis (ordem 1 e 2) com nome, parentesco, telefone e e-mail
- listagem `GET /familias`: filtros opcionais em AND; `situacaoFicha` deriva dos nomes dos responsáveis (`nome <> 'Não consta'` exato no SQL); `tipoDesafio` mapeia uma flag; `situacaoIntervencao` trata nulo/branco/“Não consta” (trim + case-insensitive) como `NAO_CONSTA`

### Encontro

- id
- data
- status
- justificativa
- observacao
- chamada_salva_em
- fechamento_automatico

### Frequencia

- id
- encontro_id
- adolescente_id
- status

### Visitante

- id
- encontro_id
- quantidade

### Chamada de liderança

- id
- data (única)
- observacao_geral (até 1000)
- criado_em / atualizado_em
- itens por discipulado (`chamadas_lideranca_discipulados`): observacao (até 500)
- presenças (`presencas_lideranca`): usuario_id, papel, situacao

### Auditoria

Tabela `auditoria` (`V2__create_identity_and_access_tables.sql`; índice `ix_auditoria_entidade_usuario` em `V6`):

| Campo | Tipo | Notas |
| --- | --- | --- |
| id | BIGSERIAL | PK |
| usuario_id | BIGINT FK → usuarios (nullable, `ON DELETE SET NULL`) | Autor; nulo em jobs/runners |
| data_hora | TIMESTAMPTZ | Default `CURRENT_TIMESTAMP` |
| entidade | VARCHAR(100) | Ex.: `USUARIO`, `ENCONTRO`, `FREQUENCIA`, `VISITANTE`, `ADOLESCENTE` |
| acao | VARCHAR(100) | Ver catálogo abaixo |
| detalhes | TEXT | JSON objeto **ou** texto livre; a API tenta parsear JSON e, se falhar, devolve `{ "texto": "..." }` |

Catálogo verificado no código (`AuditLog` / serviços):

| Entidade | Ação | Quando | Formato típico de `detalhes` |
| --- | --- | --- | --- |
| `USUARIO` | `LOGIN`, `LOGOUT`, `CRIACAO`, `ATUALIZACAO`, `SOLICITACAO_REDEFINICAO_SENHA`, `REDEFINICAO_SENHA` | Auth / gestão de usuários | `"{}"` |
| `ENCONTRO` | `CRIAR`, `ALTERAR`, `EXCLUIR` | CRUD de encontro | JSON (`id`, `situacao`, `justificativa`, `anterior`/`novo`, etc.) |
| `ENCONTRO` | `FECHAMENTO_AUTOMATICO` | `FechamentoFrequenciaJob` | JSON com `operacao` `CRIAR` ou `CONVERTER` |
| `FREQUENCIA` | `SUBSTITUIR_CHAMADA` | `PUT .../frequencias` com mudanças | JSON (`encontroId`, `alteracoes`) |
| `VISITANTE` | `ALTERAR` | `PUT .../visitantes` | JSON (`encontroId`, `anterior`, `novo`) |
| `ADOLESCENTE` | `PROMOVER_VISITANTE` | Ao salvar chamada (RN045) | Texto `chave=valor,...` |
| `ADOLESCENTE` | `AFASTAR_GOE_AUTOMATICO` | Ao salvar chamada ou na subida (RN043) | Texto `chave=valor,...` |
| `ADOLESCENTE` | `ANONIMIZACAO_DADOS_PESSOAIS` | `DELETE .../dados-pessoais` (RN062) | Texto `adolescenteId=...` |

Consulta: `GET /api/v1/auditoria` (ADMIN) — ver UC014 e `docs/08-api.md`. Sem tela dedicada no frontend.
