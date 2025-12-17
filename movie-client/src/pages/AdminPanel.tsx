import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Checkbox,
  Button,
  CircularProgress,
  Alert,
  Paper,
  Tabs,
  Tab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
} from '@mui/material';
import { DataGrid, GridColDef, trTR } from '@mui/x-data-grid';
import { People, Category as CategoryIcon, Movie, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import api from '../services/api';
import ManageCategories from './ManageCategories';
import MovieForm from '../components/MovieForm';
import { Category } from '../types/Category';
import { Movie as MovieType } from '../types/Movie';

interface User {
  id: number;
  username: string;
  email: string;
  role: 'User' | 'Admin';
}

const AdminPanel: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [movies, setMovies] = useState<MovieType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'users' | 'categories' | 'movies'>('users');
  const [isAddCategoryDialogOpen, setIsAddCategoryDialogOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [newName, setNewName] = useState('');
  const [deleteConfirmCategory, setDeleteConfirmCategory] = useState<Category | null>(null);
  const navigate = useNavigate();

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

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    
    try {
      const response = await api.post<Category>('/categories', {
        name: newCategoryName.trim(),
        slug: generateSlug(newCategoryName.trim())
      });
      
      setCategories([...categories, response.data]);
      setNewCategoryName('');
      setIsAddCategoryDialogOpen(false);
      setError('');
    } catch (err: any) {
      setError(`Kategori eklenirken hata oluştu: ${err.message}`);
    }
  };

  const handleUpdateCategory = async () => {
    if (!editingCategory || !newName.trim()) return;

    const newSlug = generateSlug(newName.trim());

    try {
      await api.put(`/categories/${editingCategory.id}`, {
        ...editingCategory,
        name: newName.trim(),
        slug: newSlug,
      });
      setCategories(categories.map(c => c.id === editingCategory.id ? { ...c, name: newName.trim(), slug: newSlug } : c));
      setEditingCategory(null);
    } catch (err: any) {
      setError('Kategori güncellenirken bir hata oluştu');
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteConfirmCategory) return;
    try {
      await api.delete(`/categories/${deleteConfirmCategory.id}`);
      setCategories(categories.filter(c => c.id !== deleteConfirmCategory.id));
      setDeleteConfirmCategory(null);
    } catch (err: any) {
      setError('Kategori silinirken bir hata oluştu');
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [usersResponse, categoriesResponse, moviesResponse] = await Promise.all([
          api.get<User[]>('/users'),
          api.get<Category[]>('/categories'),
          api.get<MovieType[]>('/movies')
        ]);

        setUsers(usersResponse.data);
        setCategories(categoriesResponse.data);
        setMovies(moviesResponse.data);
        setError('');
      } catch (err: any) {
        setError(`Veri yüklenirken hata oluştu: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await api.get<any[]>('/users'); // Backend'den kullanıcıları getir
      // API'den gelen Role/role farkını normalize et ve id'yi number'a çevir
      const normalized: User[] = response.data.map((u: any) => ({
        id: typeof u.id === 'string' ? parseInt(u.id, 10) : u.id,
        username: u.username,
        email: u.email,
        role: (u.role ?? u.Role) === 'Admin' ? 'Admin' : 'User',
      }));
      setUsers(normalized);
      setError('');
    } catch (err) {
      setError('Kullanıcılar yüklenirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  // Checkbox ile role toggle (Admin <-> User)
  const handleRoleChange = (userId: number) => {
    setUsers(prevUsers =>
      prevUsers.map(user =>
        user.id === userId
          ? { ...user, role: user.role === 'Admin' ? 'User' : 'Admin' }
          : user
      )
    );
  };

  const handleSaveRoles = async () => {
    try {
      setSaving(true);
      const updates = users.map(u => ({ userId: u.id, role: u.role }));
      await api.put('/users/update-roles', updates);
      alert('Roller başarıyla güncellendi!');
      setError('');
    } catch (err) {
      setError('Roller güncellenirken hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" mt={5}>
        <CircularProgress />
      </Box>
    );
  }

  const userColumns: GridColDef[] = [
    { field: 'username', headerName: 'Kullanıcı Adı', flex: 1, minWidth: 180 },
    { field: 'email', headerName: 'Email', flex: 1, minWidth: 220 },
    {
      field: 'isAdmin',
      headerName: 'Admin Mi?',
      width: 160,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <Checkbox
          checked={params.row.role === 'Admin'}
          onChange={() => handleRoleChange(params.row.id)}
          color="primary"
        />
      ),
    },
  ];

  const renderUsersTab = () => (
    <Box>
      <Paper elevation={3}>
        <Box sx={{ width: '100%' }}>
          <DataGrid
            autoHeight
            rows={users}
            columns={userColumns}
            disableSelectionOnClick
            getRowId={(row) => row.id}
            rowsPerPageOptions={[5, 10, 25]}
            initialState={{ pagination: { pageSize: 10 } }}
            localeText={trTR.components.MuiDataGrid.defaultProps.localeText}
          />
        </Box>
      </Paper>

      <Box mt={3} textAlign="right">
        <Button
          variant="contained"
          color="primary"
          onClick={handleSaveRoles}
          disabled={saving}
        >
          {saving ? 'Kaydediliyor...' : 'Rolleri Kaydet'}
        </Button>
      </Box>
    </Box>
  );

  return (
    <Box p={3} maxWidth="1200px" mx="auto">
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(_, newValue) => setActiveTab(newValue)}
          centered
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab 
            icon={<People />} 
            label="Kullanıcılar" 
            value="users"
            sx={{ textTransform: 'none' }}
          />
          <Tab 
            icon={<CategoryIcon />} 
            label="Kategoriler" 
            value="categories"
            sx={{ textTransform: 'none' }}
          />
          <Tab 
            icon={<Movie />} 
            label="Film Ekle" 
            value="movies"
            sx={{ textTransform: 'none' }}
          />
        </Tabs>
      </Paper>

      {activeTab === 'users' && renderUsersTab()}
      {activeTab === 'categories' && (
        <Box>
          <Box display="flex" justifyContent="flex-end" mb={2}>
            <Button variant="contained" onClick={() => setIsAddCategoryDialogOpen(true)}>
              Yeni Kategori Ekle
            </Button>
          </Box>
          <Paper elevation={3}>
            <DataGrid
              autoHeight
              rows={categories}
              getRowId={(row) => row.id}
              columns={[
                { field: 'name', headerName: 'Kategori', flex: 1, minWidth: 200 },
                {
                  field: 'actions',
                  headerName: 'İşlemler',
                  width: 140,
                  sortable: false,
                  filterable: false,
                  renderCell: (params) => (
                    <Box>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => {
                          setEditingCategory(params.row);
                          setNewName(params.row.name);
                        }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => setDeleteConfirmCategory(params.row)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  ),
                },
              ]}
              rowsPerPageOptions={[5, 10, 25]}
              initialState={{ pagination: { pageSize: 10 } }}
              disableSelectionOnClick
              localeText={trTR.components.MuiDataGrid.defaultProps.localeText}
            />
          </Paper>
        </Box>
      )}
      {activeTab === 'movies' && (
        <MovieForm 
          onSubmit={async (movieData) => {
            try {
              if ('id' in movieData) {
                await api.put(`/movies/${movieData.id}`, movieData);
              } else {
                await api.post('/movies', movieData);
              }
              // Tüm filmler listesini yenilemek için global event yayınla
              window.dispatchEvent(new Event('moviesUpdated'));
              navigate('/categories');
            } catch (err: any) {
              const status = err?.response?.status;
              if (status === 409) {
                setError('Aynı başlıkta bir film zaten var. Lütfen farklı bir başlık kullanın.');
              } else if (status === 400) {
                setError(err?.response?.data || 'Geçersiz istek. Lütfen alanları kontrol edin.');
              } else {
                setError(`Film kaydedilirken hata oluştu: ${err.message}`);
              }
            }
          }} 
          onCancel={() => setActiveTab('users')} 
        />
      )}

      {/* Add Category Dialog */}
      <Dialog open={isAddCategoryDialogOpen} onClose={() => setIsAddCategoryDialogOpen(false)}>
        <DialogTitle>Yeni Kategori Ekle</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Kategori Adı"
            fullWidth
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            helperText={newCategoryName ? `URL: ${generateSlug(newCategoryName)}` : ''}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsAddCategoryDialogOpen(false)}>İptal</Button>
          <Button onClick={handleAddCategory} variant="contained" color="primary">
            Ekle
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Category Dialog */}
      <Dialog open={!!editingCategory} onClose={() => setEditingCategory(null)}>
        <DialogTitle>Kategoriyi Düzenle</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Kategori Adı"
            fullWidth
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            helperText={newName ? `URL: ${generateSlug(newName)}` : ''}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditingCategory(null)}>İptal</Button>
          <Button onClick={handleUpdateCategory} variant="contained">Güncelle</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteConfirmCategory} onClose={() => setDeleteConfirmCategory(null)}>
        <DialogTitle>Kategoriyi sil</DialogTitle>
        <DialogContent>
          <Box>"{deleteConfirmCategory?.name}" kategorisini silmek istediğinize emin misiniz?</Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmCategory(null)}>İptal</Button>
          <Button onClick={handleDeleteCategory} color="error" variant="contained">Sil</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminPanel;
