import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AppBar, Toolbar, Button, Box, Avatar, IconButton, Menu, MenuItem, Tooltip } from '@mui/material';
import { Category } from '../types/Category';
import AddCategoryDialog from './AddCategoryDialog';
import api from '../services/api';
// import LogoutIcon from '@mui/icons-material/Logout';
// import AdminPanel from '../pages/AdminPanel';


interface NavbarProps {
  categories: Category[];
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
}

const Navbar: React.FC<NavbarProps> = ({ categories, setCategories }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isAddCategoryDialogOpen, setIsAddCategoryDialogOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [anchorElUser, setAnchorElUser] = useState<null | HTMLElement>(null);

  const handleAddCategory = async (name: string, slug: string) => {
    try {
      const response = await api.post<Category>('/categories', { name, slug });
      setCategories([...categories, response.data]);
      setIsAddCategoryDialogOpen(false);
    } catch (error) {
      console.error('Kategori eklenirken hata:', error);
      alert('Kategori eklenirken bir hata oluştu');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    navigate('/login');
  };

  const handleOpenUserMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorElUser(event.currentTarget);
  };

  const handleCloseUserMenu = () => {
    setAnchorElUser(null);
  };

  const token = localStorage.getItem('token');
  let isAdmin = false;
  let isLoggedIn = !!token;

  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const rawRoles = (
        payload.role ??
        payload.roles ??
        payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role']
      );
      const rolesArray = Array.isArray(rawRoles)
        ? rawRoles
        : rawRoles
        ? [rawRoles]
        : [];
      isAdmin = rolesArray.includes('Admin');
    } catch {
      isAdmin = false;
    }
  }

  // Load avatar
  React.useEffect(() => {
    if (!isLoggedIn) return;
    (async () => {
      try {
        const res = await api.get('/profile/me');
        setAvatarUrl(res.data.avatarUrl);
      } catch {}
    })();
  }, [isLoggedIn]);

  return (
    <>
      <AppBar position="static">
        <Toolbar sx={{ display: 'flex', justifyContent: 'space-between' }}>
          {/* Sol Menü */}
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <Button
              component={Link}
              to="/categories"
              color="inherit"
              sx={{
                bgcolor: location.pathname === '/categories' ? 'secondary.main' : 'primary.main',
                '&:hover': {
                  bgcolor: location.pathname === '/categories' ? 'secondary.dark' : 'primary.dark',
                },
                textTransform: 'none',
              }}
            >
              Tüm Filmler
            </Button>

            {categories.map((category) => (
              <Button
                key={category.id}
                component={Link}
                to={`/category/${category.slug}`}
                color="inherit"
                sx={{
                  bgcolor: location.pathname === `/category/${category.slug}` ? 'secondary.main' : 'primary.main',
                  '&:hover': {
                    bgcolor: location.pathname === `/category/${category.slug}` ? 'secondary.dark' : 'primary.dark',
                  },
                  textTransform: 'none',
                }}
              >
                {category.name}
              </Button>
            ))}

            {/* Sol menüden kaldırıldı: İzlediklerim */}
          </Box>

          {/* Sağ Menü */}
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            {isAdmin && (
              <>
                <Button
                  color="inherit"
                  variant="outlined"
                  onClick={() => navigate('/admin')}
                  sx={{ ml: 2 }}
                >
                  Admin Panel
                </Button>
                <Button
                  color="inherit"
                  variant="outlined"
                  onClick={() => navigate('/dashboard')}
                  sx={{ ml: 1 }}
                >
                  Dashboard
                </Button>
              </>
            )}

            {/* İzlediklerim Butonu - sadece giriş yapılmışsa göster (sağ grup) */}
            {isLoggedIn && (
              <Button
                component={Link}
                to="/watched-movies"
                color="inherit"
                sx={{
                  bgcolor: location.pathname === '/watched-movies' ? 'secondary.main' : 'inherit',
                  '&:hover': {
                    bgcolor: location.pathname === '/watched-movies' ? 'secondary.dark' : 'action.hover',
                  },
                  textTransform: 'none',
                }}
              >
                İzlediklerim
              </Button>
            )}

            {isLoggedIn && (
              <>
                <Tooltip title="Hesap menüsü">
                  <IconButton onClick={handleOpenUserMenu} sx={{ p: 0 }}>
                    <Avatar src={avatarUrl} sx={{ width: 36, height: 36 }}>
                      {(localStorage.getItem('username') || '?').charAt(0).toUpperCase()}
                    </Avatar>
                  </IconButton>
                </Tooltip>
                <Menu
                  sx={{ mt: '45px' }}
                  anchorEl={anchorElUser}
                  anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
                  keepMounted
                  transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                  open={Boolean(anchorElUser)}
                  onClose={handleCloseUserMenu}
                >
                  <MenuItem
                    onClick={() => {
                      handleCloseUserMenu();
                      navigate('/profile');
                    }}
                  >
                    Profili Düzenle
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      handleCloseUserMenu();
                      handleLogout();
                    }}
                  >
                    Çıkış Yap
                  </MenuItem>
                </Menu>
              </>
            )}
          </Box>
        </Toolbar>
      </AppBar>

      {/* Kategori Ekleme Diyaloğu */}
      <AddCategoryDialog
        open={isAddCategoryDialogOpen}
        onClose={() => setIsAddCategoryDialogOpen(false)}
        onSave={handleAddCategory}
      />

    </>
  );
};

export default Navbar;
