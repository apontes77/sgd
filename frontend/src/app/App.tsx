import {
  AlternateEmailRounded,
  GroupsRounded,
  InsightsRounded,
  LockRounded,
  SecurityRounded,
  VisibilityOffRounded,
  VisibilityRounded,
} from '@mui/icons-material'
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'

import AuthenticatedApp from '@/app/AuthenticatedApp'
import { authApi } from '@/features/auth/api'
import type { PasswordRecoveryClient } from '@/features/auth/PasswordRecovery'
import { ForgotPassword, ResetPassword } from '@/features/auth/PasswordRecovery'
import type { Usuario } from '@/shared/api/types'

type PublicView = 'login' | 'forgot' | 'reset'

function initialPublicState(): {
  view: PublicView
  token: string
  passwordResetSuccess: boolean
  passwordResetRequested: boolean
} {
  const url = new URL(window.location.href)
  const token = url.searchParams.get('token') ?? ''
  const passwordResetSuccess = url.searchParams.get('senhaRedefinida') === '1'
  const passwordResetRequested = url.searchParams.get('recuperacaoEnviada') === '1'
  if (url.pathname.endsWith('/redefinir-senha') && token) {
    return { view: 'reset', token, passwordResetSuccess: false, passwordResetRequested: false }
  }
  if (url.pathname.endsWith('/esqueci-senha')) {
    return { view: 'forgot', token: '', passwordResetSuccess: false, passwordResetRequested: false }
  }
  return { view: 'login', token: '', passwordResetSuccess, passwordResetRequested }
}

export default function App() {
  const initial = initialPublicState()
  const [publicView, setPublicView] = useState<PublicView>(initial.view)
  const [resetToken, setResetToken] = useState(initial.token)
  const [passwordResetSuccess, setPasswordResetSuccess] = useState(initial.passwordResetSuccess)
  const [passwordResetRequested, setPasswordResetRequested] = useState(initial.passwordResetRequested)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [currentUser, setCurrentUser] = useState<Usuario>()
  const [checkingSession, setCheckingSession] = useState(publicView === 'login' && authApi.hasSession())
  const [sessionExpired, setSessionExpired] = useState(false)
  const passwordRecoveryClient: PasswordRecoveryClient = {
    request: authApi.solicitarRedefinicaoSenha,
    reset: authApi.redefinirSenha,
  }

  function navigatePublic(
    view: PublicView,
    token = '',
    options: { passwordResetSuccess?: boolean; passwordResetRequested?: boolean } = {},
  ) {
    const path = view === 'forgot' ? '/esqueci-senha' : view === 'reset' ? '/redefinir-senha' : '/'
    const url = new URL(path, window.location.origin)
    if (view === 'reset' && token) url.searchParams.set('token', token)
    const showResetSuccess = view === 'login' && Boolean(options.passwordResetSuccess)
    const showResetRequested = view === 'login' && Boolean(options.passwordResetRequested)
    if (showResetSuccess) url.searchParams.set('senhaRedefinida', '1')
    if (showResetRequested) url.searchParams.set('recuperacaoEnviada', '1')
    window.history.pushState({}, '', url)
    setPublicView(view)
    setResetToken(token)
    setPasswordResetSuccess(showResetSuccess)
    setPasswordResetRequested(showResetRequested)
    setError('')
  }
  function finishPasswordReset() {
    authApi.logoutLocal()
    navigatePublic('login', '', { passwordResetSuccess: true })
  }
  function clearLoginNotices() {
    setSessionExpired(false)
    if (!passwordResetSuccess && !passwordResetRequested) return
    setPasswordResetSuccess(false)
    setPasswordResetRequested(false)
    const url = new URL(window.location.href)
    url.searchParams.delete('senhaRedefinida')
    url.searchParams.delete('recuperacaoEnviada')
    window.history.replaceState({}, '', url)
  }
  useEffect(() => {
    const expire = () => {
      setCurrentUser(undefined)
      setCheckingSession(false)
      setSessionExpired(true)
      setPublicView('login')
    }
    window.addEventListener('sgd:session-expired', expire)
    if (publicView === 'login' && authApi.hasSession())
      authApi
        .me()
        .then(setCurrentUser)
        .catch(() => authApi.logoutLocal())
        .finally(() => setCheckingSession(false))
    return () => window.removeEventListener('sgd:session-expired', expire)
  }, [publicView])
  useEffect(() => {
    const navigateFromHistory = () => {
      const state = initialPublicState()
      setPublicView(state.view)
      setResetToken(state.token)
      setPasswordResetSuccess(state.passwordResetSuccess)
      setPasswordResetRequested(state.passwordResetRequested)
      setError('')
    }
    window.addEventListener('popstate', navigateFromHistory)
    return () => window.removeEventListener('popstate', navigateFromHistory)
  }, [])
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    clearLoginNotices()
    setLoading(true)
    try {
      const user = await authApi.login(email, password)
      setCurrentUser(user ?? (await authApi.me()))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível entrar.')
    } finally {
      setLoading(false)
    }
  }
  async function logout() {
    try {
      await authApi.logout()
    } finally {
      setPassword('')
      setCurrentUser(undefined)
    }
  }
  if (checkingSession)
    return (
      <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <Stack alignItems="center" spacing={2}>
          <CircularProgress size={32} />
          <Typography color="text.secondary">Validando sessão...</Typography>
        </Stack>
      </Box>
    )
  if (currentUser) return <AuthenticatedApp currentUser={currentUser} onLogout={() => void logout()} />
  if (publicView !== 'login')
    return (
      <PublicRecoveryLayout>
        {publicView === 'forgot' ? (
          <ForgotPassword
            client={passwordRecoveryClient}
            onBack={() => navigatePublic('login')}
            onSuccess={() => navigatePublic('login', '', { passwordResetRequested: true })}
          />
        ) : (
          <ResetPassword client={passwordRecoveryClient} token={resetToken} onSuccess={finishPasswordReset} />
        )}
      </PublicRecoveryLayout>
    )
  return (
    <Box
      component="main"
      sx={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.2fr) minmax(460px, .8fr)' },
        bgcolor: 'background.paper',
      }}
    >
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          position: 'relative',
          overflow: 'hidden',
          p: { md: 6, lg: 9 },
          color: '#fff',
          background: (theme) => theme.app.gradient.hero,
          alignItems: 'center',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            width: 480,
            height: 480,
            borderRadius: '50%',
            border: '1px solid rgba(255,255,255,.16)',
            top: -180,
            right: -120,
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            width: 320,
            height: 320,
            borderRadius: '50%',
            bgcolor: 'rgba(255,255,255,.05)',
            bottom: -120,
            left: -80,
          }}
        />
        <Stack spacing={5} sx={{ position: 'relative', maxWidth: 620 }}>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: '24px',
                display: 'grid',
                placeItems: 'center',
                bgcolor: 'rgba(255,255,255,.16)',
                backdropFilter: 'blur(12px)',
              }}
            >
              <GroupsRounded />
            </Box>
            <Box>
              <Typography variant="h5">SGD</Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,.72)' }}>
                Gestão de discipulados
              </Typography>
            </Box>
          </Stack>
          <Box>
            <Typography component="p" variant="h1" sx={{ fontSize: { md: '2.5rem', lg: '3.25rem' }, maxWidth: 560 }}>
              Cuidado próximo, decisões mais claras.
            </Typography>
            <Typography
              sx={{ mt: 2, color: 'rgba(255,255,255,.78)', fontSize: '1.05rem', lineHeight: 1.7, maxWidth: 520 }}
            >
              Centralize frequências, acompanhe cada discipulado e transforme registros semanais em uma visão confiável
              da organização.
            </Typography>
          </Box>
          <Stack direction="row" spacing={4}>
            <Feature icon={<InsightsRounded />} label="Registre a frequência do grupo" />
            <Feature icon={<SecurityRounded />} label="Acesso por perfil" />
          </Stack>
        </Stack>
      </Box>
      <Box sx={{ display: 'grid', placeItems: 'center', p: { xs: 2.5, sm: 5, md: 6 }, bgcolor: 'background.default' }}>
        <Card
          component="form"
          onSubmit={login}
          sx={{
            width: '100%',
            maxWidth: 460,
            p: { xs: 3, sm: 4.5 },
            borderRadius: '24px',
            boxShadow: (theme) => theme.app.shadow.cardHover,
          }}
        >
          <Stack spacing={3}>
            <Box>
              <Stack direction="row" alignItems="center" spacing={1.25} sx={{ display: { md: 'none' }, mb: 3 }}>
                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: 2.5,
                    display: 'grid',
                    placeItems: 'center',
                    color: 'primary.contrastText',
                    bgcolor: 'primary.main',
                  }}
                >
                  <GroupsRounded />
                </Box>
                <Typography
                  variant="h5"
                  sx={{
                    color: (theme) =>
                      theme.palette.mode === 'dark' ? theme.palette.common.white : theme.palette.primary.dark,
                  }}
                >
                  SGD
                </Typography>
              </Stack>
              <Typography component="h1" variant="h4">
                Bem-vindo de volta
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                Entre com suas credenciais para acessar o sistema.
              </Typography>
            </Box>
            {sessionExpired && <Alert severity="warning">Sua sessão expirou. Entre de novo.</Alert>}
            {passwordResetSuccess && <Alert severity="success">Senha redefinida com sucesso. Faça login.</Alert>}
            {passwordResetRequested && <Alert severity="success">Enviamos as instruções para o seu e-mail.</Alert>}
            {error && <Alert severity="error">{error}</Alert>}
            <Stack spacing={2}>
              <TextField
                fullWidth
                required
                type="email"
                label="E-mail"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  clearLoginNotices()
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <AlternateEmailRounded fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                fullWidth
                required
                type={mostrarSenha ? 'text' : 'password'}
                label="Senha"
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  clearLoginNotices()
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockRounded fontSize="small" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        type="button"
                        edge="end"
                        aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                        onClick={() => setMostrarSenha((atual) => !atual)}
                      >
                        {mostrarSenha ? <VisibilityOffRounded /> : <VisibilityRounded />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Stack>
            <Button fullWidth size="large" type="submit" variant="contained" disabled={loading}>
              {loading ? 'Entrando...' : 'Entrar no SGD'}
            </Button>
            <Button type="button" onClick={() => navigatePublic('forgot')}>
              Esqueci minha senha
            </Button>
            <Typography variant="caption" color="text.secondary" textAlign="center">
              Acesso restrito a usuários autorizados.
            </Typography>
          </Stack>
        </Card>
      </Box>
    </Box>
  )
}

function PublicRecoveryLayout({ children }: { children: React.ReactNode }) {
  return (
    <Box
      component="main"
      sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2.5, bgcolor: 'background.default' }}
    >
      {children}
    </Box>
  )
}

function Feature({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <Stack direction="row" spacing={1.25} alignItems="center">
      <Box
        sx={{
          width: 38,
          height: 38,
          borderRadius: 2,
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'rgba(255,255,255,.12)',
        }}
      >
        {icon}
      </Box>
      <Typography variant="body2" fontWeight={600}>
        {label}
      </Typography>
    </Stack>
  )
}
