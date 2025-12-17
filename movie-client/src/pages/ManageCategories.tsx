import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  List,
  ListItem,
  IconButton,
  TextField,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Snackbar
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { Category } from '../types/Category';
import { Movie } from '../types/Movie';
import api from '../services/api';

interface ManageCategoriesProps {
  categories: Category[];
  movies: Movie[];
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
}

const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
};

const ManageCategories: React.FC<ManageCategoriesProps> = ({ categories, movies, setCategories }) => {
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [newName, setNewName] = useState('');
  const [deleteConfirmCategory, setDeleteConfirmCategory] = useState<Category | null>(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  const handleUpdateCategory = async () => {
    if (!editingCategory || !newName.trim()) return;

    const newSlug = generateSlug(newName.trim());

    try {
      await api.put(`/Categories/${editingCategory.id}`, {
        ...editingCategory,
        name: newName.trim(),
        slug: newSlug
      });

      setCategories(categories.map(cat =>
        cat.id === editingCategory.id 
          ? { ...cat, name: newName.trim(), slug: newSlug } 
          : cat
      ));

      setSnackbar({
        open: true,
        message: 'Kategori başarıyla güncellendi',
        severity: 'success'
      });
      setEditingCategory(null);
    } catch (error) {
      setSnackbar({
        open: true,
        message: 'Kategori güncellenirken bir hata oluştu',
        severity: 'error'
      });
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteConfirmCategory) return;

    try {
      await api.delete(`/Categories/${deleteConfirmCategory.id}`);
      setCategories(categories.filter(cat => cat.id !== deleteConfirmCategory.id));
      setSnackbar({
        open: true,
        message: 'Kategori başarıyla silindi',
        severity: 'success'
      });
      setDeleteConfirmCategory(null);
    } catch (error) {
      setSnackbar({
        open: true,
        message: 'Kategori silinirken bir hata oluştu',
        severity: 'error'
      });
    }
  };

  const getCategoryMoviesCount = (categoryId: number) => {
    return movies.filter(movie => movie.categoryId === categoryId).length;
  };

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', mt: 4, px: 2 }}>
      <Typography variant="h4" gutterBottom>
        Kategorileri Yönet
      </Typography>

      <Paper elevation={2}>
        <List>
          {categories.map(category => {
            const moviesCount = getCategoryMoviesCount(category.id);
            return (
              <ListItem
                key={category.id}
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid #eee'
                }}
              >
                <Box>
                  <Typography variant="h6">{category.name}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {moviesCount} film • URL: {category.slug}
                  </Typography>
                </Box>
                <Box>
                  <IconButton
                    onClick={() => {
                      setEditingCategory(category);
                      setNewName(category.name);
                    }}
                    color="primary"
                  >
                    <EditIcon />
                  </IconButton>
                  <IconButton
                    onClick={() => setDeleteConfirmCategory(category)}
                    color="error"
                    disabled={moviesCount > 0}
                  >
                    <DeleteIcon />
                  </IconButton>
                </Box>
              </ListItem>
            );
          })}
        </List>
      </Paper>

      {/* Edit Dialog */}
      <Dialog open={!!editingCategory} onClose={() => setEditingCategory(null)}>
        <DialogTitle>Kategori Düzenle</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Kategori Adı"
            fullWidth
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            helperText={`URL: ${generateSlug(newName)}`}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditingCategory(null)}>İptal</Button>
          <Button onClick={handleUpdateCategory} variant="contained">
            Güncelle
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteConfirmCategory} onClose={() => setDeleteConfirmCategory(null)}>
        <DialogTitle>Kategori Sil</DialogTitle>
        <DialogContent>
          <Typography>
            "{deleteConfirmCategory?.name}" kategorisini silmek istediğinizden emin misiniz?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmCategory(null)}>İptal</Button>
          <Button onClick={handleDeleteCategory} color="error" variant="contained">
            Sil
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for feedback */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default ManageCategories;
