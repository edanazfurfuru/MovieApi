import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
} from '@mui/material';

interface AddCategoryDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (name: string, slug: string) => void;
}

const generateSlug = (name: string): string => {
  const turkishChars: { [key: string]: string } = {
    'İ': 'i',
    'I': 'i',
    'ı': 'i',
    'Ğ': 'g',
    'ğ': 'g',
    'Ü': 'u',
    'ü': 'u',
    'Ş': 's',
    'ş': 's',
    'Ö': 'o',
    'ö': 'o',
    'Ç': 'c',
    'ç': 'c'
  };

  return name
    .split('')
    .map(char => turkishChars[char] || char)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')  // Sadece harf, rakam, boşluk ve tire bırak
    .trim()                         // Başındaki ve sonundaki boşlukları temizle
    .replace(/\s+/g, '-')          // Boşlukları tire ile değiştir
    .replace(/-+/g, '-');          // Birden fazla tireyi tek tireye indir
};

const AddCategoryDialog: React.FC<AddCategoryDialogProps> = ({
  open,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSave = () => {
    if (!name.trim()) {
      setError('Kategori adı boş olamaz');
      return;
    }
    const slug = generateSlug(name.trim());
    onSave(name.trim(), slug);
    setName('');
    setError('');
  };

  const handleClose = () => {
    setName('');
    setError('');
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Yeni Kategori Ekle</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          margin="dense"
          label="Kategori Adı"
          fullWidth
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError('');
          }}
          error={!!error}
          helperText={error || `Bağlantı: ${generateSlug(name)}`}
          onKeyPress={(e) => {
            if (e.key === 'Enter' && name.trim()) {
              handleSave();
            }
          }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} color="inherit">
          İptal
        </Button>
        <Button 
          onClick={handleSave} 
          variant="contained" 
          disabled={!name.trim()}
        >
          Kaydet
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AddCategoryDialog;
