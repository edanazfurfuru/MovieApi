import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button, Alert, Box } from '@mui/material';
import { createMovieRequest } from '../services/api';

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmitted?: () => void;
}

const RequestMovieDialog: React.FC<Props> = ({ open, onClose, onSubmitted }) => {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!title.trim()) {
      setError('Film adı zorunludur.');
      return;
    }
    try {
      setLoading(true);
      setError('');
      await createMovieRequest(title.trim(), note.trim() ? note.trim() : undefined);
      setTitle('');
      setNote('');
      onSubmitted?.();
      onClose();
    } catch (e: any) {
      setError('Talep gönderilirken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (loading) return;
    setError('');
    setTitle('');
    setNote('');
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle>Film Talep Et</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <TextField
          autoFocus
          label="Film Adı"
          fullWidth
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          margin="dense"
        />
        <TextField
          label="Not (opsiyonel)"
          fullWidth
          multiline
          minRows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          margin="dense"
        />
        <Box mt={1} />
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={loading}>İptal</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={loading}>
          {loading ? 'Gönderiliyor...' : 'Gönder'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default RequestMovieDialog;


