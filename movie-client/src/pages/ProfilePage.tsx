import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, TextField, Button, Avatar, Stack, Alert } from '@mui/material';
import RequestMovieDialog from '../components/RequestMovieDialog';
import { changePassword, getMe, updateUsername, uploadAvatar } from '../services/api';

const ProfilePage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);

  const [newUsername, setNewUsername] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [savingUsername, setSavingUsername] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [message, setMessage] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false);

  // Determine if current user is Admin
  const token = localStorage.getItem('token');
  let isAdmin = false;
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

  const load = async () => {
    setError('');
    try {
      const res = await getMe();
      setUsername(res.data.username);
      setEmail(res.data.email);
      setAvatarUrl(res.data.avatarUrl);
      setNewUsername(res.data.username);
    } catch (e: any) {
      setError(e.response?.data || 'Profil bilgileri yüklenemedi');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUsernameSave = async () => {
    setSavingUsername(true);
    setMessage('');
    setError('');
    try {
      const res = await updateUsername(newUsername.trim());
      setUsername(res.data.username);
      localStorage.setItem('username', res.data.username);
      setMessage('Kullanıcı adı güncellendi');
    } catch (e: any) {
      setError(e.response?.data || 'Kullanıcı adı güncellenemedi');
    } finally {
      setSavingUsername(false);
    }
  };

  const handlePasswordSave = async () => {
    setSavingPassword(true);
    setMessage('');
    setError('');
    try {
      await changePassword(currentPassword, newPassword);
      setMessage('Şifre güncellendi');
      setCurrentPassword('');
      setNewPassword('');
    } catch (e: any) {
      setError(e.response?.data || 'Şifre güncellenemedi');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMessage('');
    setError('');
    try {
      const res = await uploadAvatar(file);
      setAvatarUrl(res.data.avatarUrl);
      setMessage('Profil fotoğrafı güncellendi');
    } catch (e: any) {
      setError(e.response?.data || 'Profil fotoğrafı yüklenemedi');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <>
    <Box sx={{ mt: 3 }}>
      <Typography variant="h5" gutterBottom>Profil</Typography>
      {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>Profil Fotoğrafı</Typography>
        <Stack direction="row" spacing={2} alignItems="center">
          <Avatar src={avatarUrl} sx={{ width: 64, height: 64 }}>
            {username ? username.charAt(0).toUpperCase() : '?'}
          </Avatar>
          <Button variant="outlined" component="label" disabled={uploading}>
            {uploading ? 'Yükleniyor...' : 'Fotoğraf Yükle'}
            <input hidden accept="image/*" type="file" onChange={handleFileChange} />
          </Button>
          <Box flexGrow={1} />
          {!isAdmin && (
            <Button variant="contained" onClick={() => setIsRequestDialogOpen(true)}>
              Film Talep Et
            </Button>
          )}
        </Stack>
      </Paper>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>Kullanıcı Adı</Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Yeni Kullanıcı Adı"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
          />
          <Button variant="contained" onClick={handleUsernameSave} disabled={savingUsername || newUsername.trim().length < 3}>
            Kaydet
          </Button>
        </Stack>
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>Şifre Değiştir</Typography>
        <Stack spacing={2}>
          <TextField label="Mevcut Şifre" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          <TextField label="Yeni Şifre" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          <Button variant="contained" onClick={handlePasswordSave} disabled={savingPassword || newPassword.length < 6 || currentPassword.length === 0}>
            Şifreyi Güncelle
          </Button>
        </Stack>
      </Paper>
    </Box>
    <RequestMovieDialog open={isRequestDialogOpen} onClose={() => setIsRequestDialogOpen(false)} />
    </>
  );
};

export default ProfilePage;
