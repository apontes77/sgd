import { cleanup, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import AdolescentManagement from '@/features/adolescentes/AdolescentManagement'
import { render } from '@/test/test-utils'

const emptyPage = { content: [], page: 0, size: 100, totalElements: 0, totalPages: 0 }

describe('gestão de discípulos', () => {
  beforeEach(() => {
    sessionStorage.setItem('sgd.access-token', 'token')
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    sessionStorage.clear()
  })

  it('exibe o total de adolescentes ativos quando nenhum discipulado está selecionado', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/discipulados')) {
        return new Response(
          JSON.stringify({
            ...emptyPage,
            content: [
              {
                id: 1,
                nome: 'Alpha',
                discipuladorNome: 'Maria',
                faixaEtaria: 'DE_15_MAIS',
                ativo: true,
                coLideres: [],
              },
              {
                id: 2,
                nome: 'Beta',
                discipuladorNome: 'João',
                faixaEtaria: 'DE_13_A_15',
                ativo: true,
                coLideres: [],
              },
            ],
            totalElements: 2,
            totalPages: 1,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (url.includes('/adolescentes?')) {
        return new Response(
          JSON.stringify({
            content: Array.from({ length: 100 }, (_, i) => ({
              id: i + 1,
              nome: `Adolescente ${i + 1}`,
              dataNascimento: '2010-01-01',
              categoria: 'DISCIPULO',
              anonimizado: false,
              discipuladoId: 1,
              ativo: true,
            })),
            page: 0,
            size: 100,
            totalElements: 142,
            totalPages: 2,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      throw new Error(`Requisição inesperada: ${url}`)
    })

    render(<AdolescentManagement />)

    expect(await screen.findByText('142 adolescentes')).toBeInTheDocument()
    expect(screen.getByText('Selecione um discipulado')).toBeInTheDocument()

    const listagem = fetchMock.mock.calls.find(([url]) => String(url).includes('/adolescentes?'))
    expect(String(listagem?.[0])).toContain('ativo=true')
    expect(String(listagem?.[0])).not.toContain('discipuladoId=')
  })

  it('pré-seleciona o discipulado inicial e lista filtrada', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/discipulados')) {
        return new Response(
          JSON.stringify({
            ...emptyPage,
            content: [
              {
                id: 1,
                nome: 'Alpha',
                discipuladorNome: 'Maria',
                faixaEtaria: 'DE_15_MAIS',
                ativo: true,
                coLideres: [],
              },
              {
                id: 2,
                nome: 'Beta',
                discipuladorNome: 'João',
                faixaEtaria: 'DE_13_A_15',
                ativo: true,
                coLideres: [],
              },
            ],
            totalElements: 2,
            totalPages: 1,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (url.includes('/adolescentes?')) {
        return new Response(
          JSON.stringify({
            content: [
              {
                id: 10,
                nome: 'Ana',
                dataNascimento: '2010-01-01',
                categoria: 'DISCIPULO',
                anonimizado: false,
                discipuladoId: 1,
                ativo: true,
              },
            ],
            page: 0,
            size: 100,
            totalElements: 1,
            totalPages: 1,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      throw new Error(`Requisição inesperada: ${url}`)
    })

    render(<AdolescentManagement discipuladoInicial={1} />)

    expect(await screen.findByText('1 adolescente')).toBeInTheDocument()
    expect(screen.queryByText('Selecione um discipulado')).not.toBeInTheDocument()
    expect(await screen.findByText('Ana')).toBeInTheDocument()
    expect(screen.queryByText(/potencial discípulo GOE/i)).not.toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/alertas-goe'))).toBe(false)

    const listagem = fetchMock.mock.calls.find(([url]) => String(url).includes('/adolescentes?'))
    expect(String(listagem?.[0])).toContain('discipuladoId=1')
    expect(String(listagem?.[0])).toContain('ativo=true')
  })

  it('em discipulado de formação, lista discípulos sem subdividir por categoria e mostra estrutura', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/discipulados')) {
        return new Response(
          JSON.stringify({
            ...emptyPage,
            content: [
              {
                id: 1,
                nome: 'Formação Norte',
                discipuladorNome: 'Maria',
                emFormacao: true,
                ativo: true,
                coLideres: [],
              },
            ],
            totalElements: 1,
            totalPages: 1,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (url.includes('/adolescentes?')) {
        return new Response(
          JSON.stringify({
            content: [
              {
                id: 10,
                nome: 'Carla',
                dataNascimento: '1990-01-01',
                categoria: 'DISCIPULO',
                estrutura: 'Célula A',
                anonimizado: false,
                discipuladoId: 1,
                ativo: true,
              },
            ],
            page: 0,
            size: 100,
            totalElements: 1,
            totalPages: 1,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      throw new Error(`Requisição inesperada: ${url}`)
    })

    render(<AdolescentManagement discipuladoInicial={1} />)

    expect(await screen.findByText('Carla')).toBeInTheDocument()
    expect(screen.getByText('1 discípulo')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Discípulos' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Estrutura' })).toBeInTheDocument()
    expect(screen.getByText('Célula A')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Visitantes' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Discípulos GOE' })).not.toBeInTheDocument()
    expect(screen.queryByText('Idade do discipulado')).not.toBeInTheDocument()
    expect(screen.queryByText('Co-líder:')).not.toBeInTheDocument()
  })

  it('na listagem de Discípulos GOE, oculta a coluna Estrutura', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/discipulados')) {
        return new Response(
          JSON.stringify({
            ...emptyPage,
            content: [
              {
                id: 1,
                nome: 'Alpha',
                discipuladorNome: 'Maria',
                faixaEtaria: 'DE_15_MAIS',
                ativo: true,
                coLideres: [],
              },
            ],
            totalElements: 1,
            totalPages: 1,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (url.includes('/adolescentes?')) {
        return new Response(
          JSON.stringify({
            content: [
              {
                id: 10,
                nome: 'Bruno',
                dataNascimento: '2010-01-01',
                categoria: 'DISCIPULO_GOE',
                estrutura: 'Não deve aparecer',
                motivoAfastamento: 'Mudou de cidade',
                anonimizado: false,
                discipuladoId: 1,
                ativo: true,
              },
            ],
            page: 0,
            size: 100,
            totalElements: 1,
            totalPages: 1,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      throw new Error(`Requisição inesperada: ${url}`)
    })

    render(<AdolescentManagement discipuladoInicial={1} />)

    expect(await screen.findByText('Bruno')).toBeInTheDocument()
    const goeHeading = screen.getByRole('heading', { name: 'Discípulos GOE' })
    const goeSection = goeHeading.closest('.MuiPaper-root') ?? goeHeading.parentElement?.parentElement
    expect(goeSection).toBeTruthy()
    expect(
      within(goeSection as HTMLElement).getByRole('columnheader', { name: 'Motivo do afastamento' }),
    ).toBeInTheDocument()
    expect(within(goeSection as HTMLElement).queryByRole('columnheader', { name: 'Estrutura' })).not.toBeInTheDocument()
    expect(within(goeSection as HTMLElement).queryByText('Não deve aparecer')).not.toBeInTheDocument()
  })

  it('no modo somente leitura lista membros sem cadastro, edição ou ficha de família', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('/discipulados')) {
        return new Response(
          JSON.stringify({
            ...emptyPage,
            content: [
              {
                id: 1,
                nome: 'Alpha',
                discipuladorNome: 'Maria',
                faixaEtaria: 'DE_15_MAIS',
                ativo: true,
                coLideres: [],
              },
            ],
            totalElements: 1,
            totalPages: 1,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (url.includes('/adolescentes?')) {
        return new Response(
          JSON.stringify({
            content: [
              {
                id: 10,
                nome: 'Ana',
                dataNascimento: '2010-01-01',
                categoria: 'DISCIPULO',
                anonimizado: false,
                discipuladoId: 1,
                ativo: true,
              },
            ],
            page: 0,
            size: 100,
            totalElements: 1,
            totalPages: 1,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      throw new Error(`Requisição inesperada: ${url}`)
    })

    render(<AdolescentManagement discipuladoInicial={1} podeEditar={false} podeFamilia={false} />)

    expect(await screen.findByText('Ana')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cadastrar discípulo' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ações de Ana' })).not.toBeInTheDocument()
    expect(screen.queryByText('Ficha de família')).not.toBeInTheDocument()
  })
})
