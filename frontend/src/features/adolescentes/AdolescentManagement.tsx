import { AddRounded, SearchRounded } from '@mui/icons-material'
import {
  Alert,
  Autocomplete,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import type { FormEvent, ReactNode } from 'react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { AdolescenteFormFields } from '@/features/adolescentes/AdolescenteFormFields'
import type { Adolescente, AdolescenteInput, DiscipuladoResumo } from '@/features/adolescentes/api'
import { adolescentesApi } from '@/features/adolescentes/api'
import {
  familiaApi,
  type FamiliaInput,
  familiaNaoConsta,
  toFamiliaPayload,
  validarFamiliaObrigatoria,
} from '@/features/familia/api'
import { FamilyFormFields } from '@/features/familia/FamilyFormFields'
import { labelDiscipulado } from '@/shared/api/types'
import {
  DataTableCard,
  DiscipuladoLiderancaInfo,
  EmptyState,
  FilterToolbar,
  FormSheet,
  PageHeader,
  RowActionsMenu,
  SectionCard,
  StatusChip,
} from '@/shared/ui'
import { mensagemTelefoneInvalido, telefoneValido, validarTelefoneAdolescente } from '@/shared/validation/telefone'

const hoje = () => new Date().toISOString().slice(0, 10)

function idadeAnos(dataNascimento: string): number {
  const nasc = new Date(`${dataNascimento}T12:00:00`)
  const agora = new Date()
  let idade = agora.getFullYear() - nasc.getFullYear()
  const m = agora.getMonth() - nasc.getMonth()
  if (m < 0 || (m === 0 && agora.getDate() < nasc.getDate())) idade -= 1
  return idade
}

function aniversario(dataNascimento: string): string {
  const d = new Date(`${dataNascimento}T12:00:00`)
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

function inputFromAdolescente(a: Adolescente): AdolescenteInput {
  const semTelefone = a.categoria === 'DISCIPULO_GOE' && !a.telefone?.trim()
  return {
    nome: a.nome,
    dataNascimento: a.dataNascimento,
    telefone: a.telefone ?? '',
    naoPossuiTelefone: semTelefone,
    instagram: a.instagram ?? '',
    consentimentoEm: a.consentimentoEm ?? hoje(),
    categoria: a.categoria,
    estrutura: a.estrutura ?? '',
    motivoAfastamento: a.motivoAfastamento ?? '',
    discipuladoId: a.discipuladoId,
    ativo: a.ativo,
  }
}

const vazio: AdolescenteInput = {
  nome: '',
  dataNascimento: '',
  telefone: '',
  naoPossuiTelefone: false,
  instagram: '',
  consentimentoEm: '',
  categoria: 'DISCIPULO',
  estrutura: '',
  motivoAfastamento: '',
  discipuladoId: 0,
  ativo: true,
}

function validarFormularioAdolescente(form: AdolescenteInput): string | null {
  if (!form.naoPossuiTelefone && !telefoneValido(form.telefone)) {
    return mensagemTelefoneInvalido('telefone do adolescente')
  }
  return validarTelefoneAdolescente(form.categoria, form)
}

export default function AdolescentManagement({
  discipuladoInicial,
  podeAnonimizar = false,
  podeEditar = true,
  podeFamilia = false,
  podeTransferir = false,
}: {
  discipuladoInicial?: number
  podeAnonimizar?: boolean
  podeEditar?: boolean
  podeFamilia?: boolean
  podeTransferir?: boolean
}) {
  const [items, setItems] = useState<Adolescente[]>([])
  const [totalAtivos, setTotalAtivos] = useState(0)
  const [discipulados, setDiscipulados] = useState<DiscipuladoResumo[]>([])
  const [filtro, setFiltro] = useState<number>(discipuladoInicial && discipuladoInicial > 0 ? discipuladoInicial : 0)
  const [form, setForm] = useState<AdolescenteInput>(vazio)
  const [familiaForm, setFamiliaForm] = useState<FamiliaInput>(familiaNaoConsta())
  const [editando, setEditando] = useState<Adolescente | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [familiaAlvo, setFamiliaAlvo] = useState<Adolescente | null>(null)
  const [familiaDialog, setFamiliaDialog] = useState<FamiliaInput>(familiaNaoConsta())
  const [transferindo, setTransferindo] = useState<Adolescente | null>(null)
  const [inativando, setInativando] = useState<Adolescente | null>(null)
  const [anonimizando, setAnonimizando] = useState<Adolescente | null>(null)
  const [destino, setDestino] = useState(0)
  const [dataTransferencia, setDataTransferencia] = useState(hoje())
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [busca, setBusca] = useState('')

  const carregarDiscipulados = useCallback(async () => {
    try {
      const ds = await adolescentesApi.listarDiscipulados()
      setDiscipulados(ds.content)
      setFiltro((atual) => {
        if (atual && ds.content.some((d) => d.id === atual)) return atual
        if (ds.content.length === 1) return ds.content[0].id
        return atual
      })
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar discipulados.')
    }
  }, [])

  const carregar = useCallback(async () => {
    try {
      setErro('')
      const pagina = await adolescentesApi.listar(filtro || undefined, true)
      setTotalAtivos(pagina.totalElements)
      setItems(
        pagina.content.map((a) => ({
          ...a,
          categoria: a.categoria ?? 'DISCIPULO',
        })),
      )
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar adolescentes.')
    }
  }, [filtro])

  useEffect(() => {
    void carregarDiscipulados()
  }, [carregarDiscipulados])

  useEffect(() => {
    void carregar()
  }, [carregar])

  const termoBusca = busca.trim().toLocaleLowerCase('pt-BR')
  const visiveis = useMemo(
    () => (termoBusca ? items.filter((a) => a.nome.toLocaleLowerCase('pt-BR').includes(termoBusca)) : items),
    [items, termoBusca],
  )
  const discipulos = useMemo(() => visiveis.filter((a) => (a.categoria ?? 'DISCIPULO') === 'DISCIPULO'), [visiveis])
  const visitantes = useMemo(() => visiveis.filter((a) => a.categoria === 'VISITANTE'), [visiveis])
  const goe = useMemo(() => visiveis.filter((a) => a.categoria === 'DISCIPULO_GOE'), [visiveis])
  const discipuladoAtual = useMemo(() => discipulados.find((d) => d.id === filtro), [discipulados, filtro])
  const listagemSimples = Boolean(discipuladoAtual?.emFormacao)
  const podeCadastrar = podeEditar && filtro > 0

  function novo() {
    if (!filtro) {
      setErro('Selecione um discipulado para cadastrar.')
      return
    }
    setEditando(null)
    setForm({
      ...vazio,
      consentimentoEm: hoje(),
      discipuladoId: filtro,
      categoria: 'DISCIPULO',
    })
    setFamiliaForm(familiaNaoConsta())
    setSucesso('')
    setDrawerOpen(true)
  }

  function editar(a: Adolescente) {
    setEditando(a)
    setForm(inputFromAdolescente(a))
    setFamiliaForm(familiaNaoConsta())
    setSucesso('')
    setDrawerOpen(true)
  }

  function fecharDrawer() {
    if (!salvando) {
      setDrawerOpen(false)
      setEditando(null)
      setForm(vazio)
      setFamiliaForm(familiaNaoConsta())
    }
  }

  async function abrirFamilia(a: Adolescente) {
    setErro('')
    setFamiliaAlvo(a)
    try {
      const ficha = await familiaApi.obter(a.id)
      setFamiliaDialog({
        cep: ficha.cep,
        rua: ficha.rua,
        numero: ficha.numero,
        complemento: ficha.complemento,
        bairro: ficha.bairro,
        cidade: ficha.cidade,
        situacaoIgreja: ficha.situacaoIgreja,
        atuaOnde: ficha.atuaOnde,
        situacaoPais: ficha.situacaoPais,
        descricao: ficha.descricao,
        desafioFinanceiro: ficha.desafioFinanceiro,
        desafioEmocional: ficha.desafioEmocional,
        desafioEspiritual: ficha.desafioEspiritual,
        desafiosDescricao: ficha.desafiosDescricao,
        atividadesJuntas: ficha.atividadesJuntas,
        rotinaSemana: ficha.rotinaSemana,
        irmaoDokmos: ficha.irmaoDokmos,
        pedidoOracao: ficha.pedidoOracao,
        intervencao: ficha.intervencao,
        observacaoDiscipulador: ficha.observacaoDiscipulador,
        observacaoGerente: ficha.observacaoGerente,
        responsavel1: ficha.responsavel1,
        responsavel2: ficha.responsavel2,
      })
    } catch {
      setFamiliaDialog(familiaNaoConsta())
    }
  }

  async function salvarFamiliaDialog() {
    if (!familiaAlvo) return
    setSalvando(true)
    setErro('')
    try {
      await familiaApi.salvar(familiaAlvo.id, familiaDialog)
      setFamiliaAlvo(null)
      setSucesso('Ficha de família salva.')
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar a ficha de família.')
    } finally {
      setSalvando(false)
    }
  }

  async function salvar(event: FormEvent) {
    event.preventDefault()
    const paraSalvar: AdolescenteInput = {
      ...form,
      categoria: listagemSimples ? 'DISCIPULO' : form.categoria,
    }
    if (!listagemSimples && paraSalvar.categoria === 'DISCIPULO_GOE' && !paraSalvar.motivoAfastamento?.trim()) {
      setErro('Informe o motivo do afastamento para Discípulo GOE.')
      return
    }
    const erroValidacao = validarFormularioAdolescente(paraSalvar)
    if (erroValidacao) {
      setErro(erroValidacao)
      return
    }
    if (!editando && podeFamilia) {
      const erroFamilia = validarFamiliaObrigatoria(familiaForm)
      if (erroFamilia) {
        setErro(erroFamilia)
        return
      }
    }
    setSalvando(true)
    setErro('')
    setSucesso('')
    try {
      const payload: AdolescenteInput = {
        ...paraSalvar,
        telefone: paraSalvar.naoPossuiTelefone ? '' : paraSalvar.telefone,
        naoPossuiTelefone: Boolean(paraSalvar.naoPossuiTelefone),
      }
      if (editando) await adolescentesApi.atualizar(editando.id, payload)
      else await adolescentesApi.criar(podeFamilia ? { ...payload, familia: toFamiliaPayload(familiaForm) } : payload)
      setSucesso(editando ? 'Adolescente atualizado.' : 'Adolescente cadastrado.')
      setEditando(null)
      setForm(vazio)
      setFamiliaForm(familiaNaoConsta())
      setDrawerOpen(false)
      await carregar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar.')
    } finally {
      setSalvando(false)
    }
  }

  async function inativar() {
    if (!inativando) return
    const a = inativando
    setSalvando(true)
    setErro('')
    try {
      await adolescentesApi.atualizar(a.id, { ...inputFromAdolescente(a), ativo: false })
      setInativando(null)
      setSucesso('Adolescente inativado.')
      await carregar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível inativar.')
    } finally {
      setSalvando(false)
    }
  }

  async function anonimizar() {
    if (!anonimizando) return
    const a = anonimizando
    setSalvando(true)
    setErro('')
    try {
      await adolescentesApi.anonimizar(a.id)
      setAnonimizando(null)
      setSucesso('Dados pessoais anonimizados. O histórico de frequência foi preservado.')
      await carregar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível anonimizar.')
    } finally {
      setSalvando(false)
    }
  }

  async function transferir() {
    if (!transferindo || !destino) return
    setSalvando(true)
    setErro('')
    try {
      await adolescentesApi.transferir(transferindo.id, destino, dataTransferencia)
      setTransferindo(null)
      setSucesso('Transferência concluída.')
      await carregar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível transferir.')
    } finally {
      setSalvando(false)
    }
  }

  function acoesLinha(a: Adolescente) {
    const actions = [
      ...(podeFamilia ? [{ label: 'Ficha de família', onClick: () => void abrirFamilia(a) }] : []),
      ...(podeEditar
        ? [
            { label: 'Editar', onClick: () => editar(a) },
            ...(podeTransferir
              ? [
                  {
                    label: 'Transferir',
                    onClick: () => {
                      setTransferindo(a)
                      setDestino(0)
                    },
                  },
                ]
              : []),
            ...(a.ativo ? [{ label: 'Inativar', onClick: () => setInativando(a), color: 'warning' as const }] : []),
          ]
        : []),
      ...(podeAnonimizar && !a.anonimizado
        ? [{ label: 'Excluir dados', onClick: () => setAnonimizando(a), color: 'error' as const }]
        : []),
    ]
    return <RowActionsMenu ariaLabel={`Ações de ${a.nome}`} actions={actions} />
  }

  return (
    <Stack spacing={3}>
      <PageHeader
        title="Gestão de Discípulos"
        description={
          listagemSimples
            ? 'Liste os discípulos do grupo de formação selecionado.'
            : 'Liste discípulos, visitantes e discípulos GOE do discipulado selecionado.'
        }
        eyebrow="Gestão"
        action={
          podeEditar ? (
            <Button variant="contained" startIcon={<AddRounded />} onClick={novo} disabled={!podeCadastrar}>
              Cadastrar discípulo
            </Button>
          ) : undefined
        }
      />
      {erro && (
        <Alert severity="error" onClose={() => setErro('')}>
          {erro}
        </Alert>
      )}
      {sucesso && (
        <Alert severity="success" onClose={() => setSucesso('')}>
          {sucesso}
        </Alert>
      )}
      <FilterToolbar>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ sm: 'center' }}
          gap={2}
        >
          <Stack spacing={1.25} sx={{ minWidth: { xs: '100%', sm: 320 }, width: { xs: '100%', sm: 'auto' } }}>
            <Autocomplete
              options={discipulados}
              value={discipulados.find((d) => d.id === filtro) ?? null}
              onChange={(_, value) => {
                setFiltro(value?.id ?? 0)
              }}
              getOptionLabel={labelDiscipulado}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              noOptionsText="Nenhum discipulado encontrado"
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Discipulado"
                  placeholder="Pesquisar discipulado ou discipulador"
                  required={discipulados.length > 1}
                  InputProps={{
                    ...params.InputProps,
                    startAdornment: (
                      <>
                        <InputAdornment position="start">
                          <SearchRounded fontSize="small" color="action" />
                        </InputAdornment>
                        {params.InputProps.startAdornment}
                      </>
                    ),
                  }}
                />
              )}
            />
            <TextField
              label="Buscar por nome"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Digite parte do nome"
              fullWidth
            />
            {discipuladoAtual && (
              <DiscipuladoLiderancaInfo
                discipuladorNome={discipuladoAtual.discipuladorNome}
                coLideres={discipuladoAtual.coLideres}
                faixaEtaria={discipuladoAtual.faixaEtaria}
                showFaixaEtaria={!listagemSimples}
                ocultarCoLideres={listagemSimples}
              />
            )}
          </Stack>
          <Typography variant="body2" color="text.secondary">
            {totalAtivos}{' '}
            {listagemSimples
              ? `discípulo${totalAtivos === 1 ? '' : 's'}`
              : `adolescente${totalAtivos === 1 ? '' : 's'}`}
          </Typography>
        </Stack>
      </FilterToolbar>

      {filtro === 0 ? (
        <EmptyState
          title="Selecione um discipulado"
          description="Gerentes e administradores visualizam o cadastro por discipulado."
        />
      ) : (
        <>
          {listagemSimples ? (
            <CategoriaSection
              titulo="Discípulos"
              items={visiveis}
              empty="Nenhum discípulo neste discipulado de formação."
              emptyAction={podeCadastrar ? { label: 'Cadastrar discípulo', onClick: novo } : undefined}
              acoes={acoesLinha}
              onEditar={podeEditar ? editar : undefined}
              onAbrirFamilia={podeFamilia ? (a) => void abrirFamilia(a) : undefined}
            />
          ) : (
            <>
              <CategoriaSection
                titulo="Discípulos ativos"
                items={discipulos}
                empty={termoBusca ? 'Nenhum discípulo com esse nome.' : 'Nenhum discípulo neste discipulado.'}
                emptyAction={!termoBusca && podeCadastrar ? { label: 'Cadastrar discípulo', onClick: novo } : undefined}
                acoes={acoesLinha}
                onEditar={podeEditar ? editar : undefined}
                onAbrirFamilia={podeFamilia ? (a) => void abrirFamilia(a) : undefined}
              />
              <CategoriaSection
                titulo="Visitantes"
                items={visitantes}
                empty="Nenhum visitante cadastrado neste discipulado."
                acoes={acoesLinha}
                onEditar={podeEditar ? editar : undefined}
                onAbrirFamilia={podeFamilia ? (a) => void abrirFamilia(a) : undefined}
              />
              <CategoriaSection
                titulo="Discípulos GOE"
                items={goe}
                empty="Nenhum discípulo GOE neste discipulado."
                acoes={acoesLinha}
                mostrarMotivo
                ocultarEstrutura
                onEditar={podeEditar ? editar : undefined}
                onAbrirFamilia={podeFamilia ? (a) => void abrirFamilia(a) : undefined}
              />
            </>
          )}
        </>
      )}

      <FormSheet
        open={drawerOpen}
        onClose={fecharDrawer}
        title={editando ? (listagemSimples ? 'Editar discípulo' : 'Editar adolescente') : 'Cadastrar discípulo'}
        width={560}
        component="form"
        onSubmit={salvar}
        actions={
          <>
            <Button onClick={fecharDrawer}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={salvando || !form.discipuladoId}>
              {salvando ? 'Salvando...' : 'Salvar'}
            </Button>
          </>
        }
      >
        {erro && <Alert severity="error">{erro}</Alert>}
        <AdolescenteFormFields
          value={form}
          onChange={(patch) => setForm({ ...form, ...patch })}
          disabled={salvando}
          listagemSimples={listagemSimples}
        />
        <FormControl required>
          <InputLabel>Discipulado</InputLabel>
          <Select
            disabled={Boolean(editando)}
            label="Discipulado"
            value={form.discipuladoId}
            onChange={(e) => setForm({ ...form, discipuladoId: Number(e.target.value) })}
          >
            {discipulados.map((d) => (
              <MenuItem key={d.id} value={d.id}>
                {labelDiscipulado(d)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        {!editando && podeFamilia && (
          <FamilyFormFields value={familiaForm} onChange={setFamiliaForm} disabled={salvando} />
        )}
        {editando && (
          <Stack spacing={1.5}>
            <Stack direction="row" alignItems="center">
              <Switch checked={form.ativo} onChange={(e) => setForm({ ...form, ativo: e.target.checked })} />
              <Typography>Cadastro ativo</Typography>
            </Stack>
            {podeFamilia && (
              <Stack spacing={0.5}>
                <Typography variant="subtitle2" fontWeight={700}>
                  Ficha de família
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  A ficha é editada em janela própria para não misturar com os dados cadastrais.
                </Typography>
                <Button
                  variant="outlined"
                  onClick={() => void abrirFamilia(editando)}
                  disabled={salvando}
                  sx={{ alignSelf: 'flex-start' }}
                >
                  Abrir ficha de família
                </Button>
              </Stack>
            )}
          </Stack>
        )}
      </FormSheet>

      {podeFamilia && (
        <Dialog open={Boolean(familiaAlvo)} onClose={() => !salvando && setFamiliaAlvo(null)} fullWidth maxWidth="md">
          <DialogTitle>Família de {familiaAlvo?.nome}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} mt={1}>
              <FamilyFormFields value={familiaDialog} onChange={setFamiliaDialog} disabled={salvando || !podeEditar} />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setFamiliaAlvo(null)}>Cancelar</Button>
            {podeEditar && (
              <Button variant="contained" disabled={salvando} onClick={() => void salvarFamiliaDialog()}>
                {salvando ? 'Salvando...' : 'Salvar ficha'}
              </Button>
            )}
          </DialogActions>
        </Dialog>
      )}

      <Dialog open={Boolean(transferindo)} onClose={() => setTransferindo(null)} fullWidth maxWidth="sm">
        <DialogTitle>Transferir {transferindo?.nome}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <Typography color="text.secondary">O histórico anterior será preservado.</Typography>
            <FormControl required>
              <InputLabel>Novo discipulado</InputLabel>
              <Select label="Novo discipulado" value={destino} onChange={(e) => setDestino(Number(e.target.value))}>
                {discipulados
                  .filter((d) => d.id !== transferindo?.discipuladoId)
                  .map((d) => (
                    <MenuItem key={d.id} value={d.id}>
                      {labelDiscipulado(d)}
                    </MenuItem>
                  ))}
              </Select>
            </FormControl>
            <TextField
              required
              type="date"
              label="Data de início"
              InputLabelProps={{ shrink: true }}
              value={dataTransferencia}
              onChange={(e) => setDataTransferencia(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTransferindo(null)}>Cancelar</Button>
          <Button variant="contained" disabled={!destino || salvando} onClick={() => void transferir()}>
            Transferir
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(inativando)} onClose={() => setInativando(null)} fullWidth maxWidth="xs">
        <DialogTitle>Inativar adolescente?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            O cadastro de {inativando?.nome} será inativado, mas todo o histórico permanecerá disponível.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInativando(null)}>Cancelar</Button>
          <Button color="warning" variant="contained" disabled={salvando} onClick={() => void inativar()}>
            Inativar
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(anonimizando)} onClose={() => setAnonimizando(null)} fullWidth maxWidth="xs">
        <DialogTitle>Excluir dados pessoais?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            Os dados pessoais de {anonimizando?.nome} (nome, contato e responsável) serão removidos de forma permanente
            para atender a um pedido de exclusão. O histórico de frequência é preservado de forma anonimizada. Esta ação
            não pode ser desfeita.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAnonimizando(null)}>Cancelar</Button>
          <Button color="error" variant="contained" disabled={salvando} onClick={() => void anonimizar()}>
            Excluir dados
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

function CategoriaSection({
  titulo,
  items,
  empty,
  emptyAction,
  acoes,
  mostrarMotivo = false,
  ocultarEstrutura = false,
  onEditar,
  onAbrirFamilia,
}: {
  titulo: string
  items: Adolescente[]
  empty: string
  emptyAction?: { label: string; onClick: () => void }
  acoes: (a: Adolescente) => ReactNode
  mostrarMotivo?: boolean
  ocultarEstrutura?: boolean
  onEditar?: (a: Adolescente) => void
  onAbrirFamilia?: (a: Adolescente) => void
}) {
  return (
    <SectionCard>
      <Stack spacing={2}>
        <Typography variant="h6" fontWeight={700}>
          {titulo}
        </Typography>
        <DataTableCard>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Nome</TableCell>
                <TableCell>Idade</TableCell>
                <TableCell>Aniv.</TableCell>
                <TableCell>Tel.</TableCell>
                {!ocultarEstrutura && <TableCell>Estrutura</TableCell>}
                {mostrarMotivo && <TableCell>Motivo do afastamento</TableCell>}
                <TableCell>Situação</TableCell>
                {onAbrirFamilia && <TableCell>Famílias</TableCell>}
                <TableCell align="right">Ações</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((a) => (
                <TableRow key={a.id} hover>
                  <TableCell>
                    {onEditar ? (
                      <Button
                        variant="text"
                        size="small"
                        onClick={() => onEditar(a)}
                        sx={{
                          px: 0.5,
                          minWidth: 0,
                          justifyContent: 'flex-start',
                          fontWeight: 650,
                          textTransform: 'none',
                        }}
                      >
                        {a.nome}
                      </Button>
                    ) : (
                      <Typography variant="body2" fontWeight={650}>
                        {a.nome}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>{idadeAnos(a.dataNascimento)}a</TableCell>
                  <TableCell>{aniversario(a.dataNascimento)}</TableCell>
                  <TableCell>{a.telefone || '—'}</TableCell>
                  {!ocultarEstrutura && <TableCell>{a.estrutura || '—'}</TableCell>}
                  {mostrarMotivo && <TableCell>{a.motivoAfastamento || '—'}</TableCell>}
                  <TableCell>
                    <StatusChip active={a.ativo} />
                  </TableCell>
                  {onAbrirFamilia && (
                    <TableCell>
                      <Button size="small" variant="outlined" onClick={() => onAbrirFamilia(a)}>
                        Abrir ficha
                      </Button>
                    </TableCell>
                  )}
                  <TableCell align="right">{acoes(a)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {items.length === 0 && (
            <EmptyState
              title={empty}
              description=""
              action={
                emptyAction ? (
                  <Button variant="contained" onClick={emptyAction.onClick}>
                    {emptyAction.label}
                  </Button>
                ) : undefined
              }
            />
          )}
        </DataTableCard>
      </Stack>
    </SectionCard>
  )
}
