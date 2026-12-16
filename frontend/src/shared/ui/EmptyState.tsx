import { Stack, Typography } from '@mui/material'
import type { ReactNode } from 'react'

export function EmptyState({
  title,
  description = 'Não há dados para exibir.',
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <Stack alignItems="center" textAlign="center" spacing={1.25} sx={{ py: 5, px: 2 }}>
      <Typography variant="h6">{title}</Typography>
      {description ? (
        <Typography variant="body2" color="text.secondary">
          {description}
        </Typography>
      ) : null}
      {action}
    </Stack>
  )
}
