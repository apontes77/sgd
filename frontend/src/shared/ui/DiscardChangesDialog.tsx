import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'

export function DiscardChangesDialog({
  open,
  onCancel,
  onConfirm,
}: {
  open: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <Dialog open={open} onClose={onCancel} fullWidth maxWidth="xs">
      <DialogTitle>Descartar alterações?</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary">A chamada ainda não foi salva.</Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>Continuar editando</Button>
        <Button variant="contained" color="warning" onClick={onConfirm}>
          Descartar
        </Button>
      </DialogActions>
    </Dialog>
  )
}
