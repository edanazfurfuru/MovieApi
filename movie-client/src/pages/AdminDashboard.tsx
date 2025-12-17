import React, { useEffect, useState } from 'react';
import { Box, Paper, Typography, Grid, List, ListItem, ListItemText, Divider, CircularProgress, Alert, Select, MenuItem } from '@mui/material';
import { DataGrid, GridColDef, trTR } from '@mui/x-data-grid';
import { getAdminStats, getAdminMovieRequests, updateMovieRequestStatus, MovieRequestDto } from '../services/api';

interface TopMovie {
  id: number;
  title: string;
  categoryId?: number | null;
  categoryName?: string | null;
  watchCount: number;
}

interface TopCategory {
  id: number;
  name: string;
  watchCount: number;
}

interface AdminStatsResponse {
  userCount: number;
  topMovies?: TopMovie[];
  topCategories?: TopCategory[];
}

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [requests, setRequests] = useState<MovieRequestDto[]>([]);
  const [reqLoading, setReqLoading] = useState<boolean>(false);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        const res = await getAdminStats(5);
        setStats(res.data as AdminStatsResponse);
        setError('');
      } catch (err: any) {
        setError('Dashboard verileri alınırken bir hata oluştu.');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const fetchRequests = async () => {
    try {
      setReqLoading(true);
      const res = await getAdminMovieRequests();
      setRequests(res.data);
    } catch (e) {
      // ignore
    } finally {
      setReqLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" mt={5}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Box p={2}>
      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Toplam Kullanıcı
            </Typography>
            <Typography variant="h3" color="primary">
              {stats?.userCount ?? 0}
            </Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              En Çok İzlenen Filmler (Top 5)
            </Typography>
            <List dense>
              {(stats?.topMovies ?? []).map((m) => (
                <React.Fragment key={m.id}>
                  <ListItem>
                    <ListItemText
                      primary={`${m.title}`}
                      secondary={`Kategori: ${m.categoryName ?? '-'} • İzlenme: ${m.watchCount}`}
                    />
                  </ListItem>
                  <Divider component="li" />
                </React.Fragment>
              ))}
              {(!stats?.topMovies || stats.topMovies.length === 0) && (
                <Typography variant="body2" color="text.secondary">Veri yok</Typography>
              )}
            </List>
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              En Çok İzlenen Kategoriler (Top 5)
            </Typography>
            <List dense>
              {(stats?.topCategories ?? []).map((c) => (
                <React.Fragment key={c.id}>
                  <ListItem>
                    <ListItemText
                      primary={c.name}
                      secondary={`İzlenme: ${c.watchCount}`}
                    />
                  </ListItem>
                  <Divider component="li" />
                </React.Fragment>
              ))}
              {(!stats?.topCategories || stats.topCategories.length === 0) && (
                <Typography variant="body2" color="text.secondary">Veri yok</Typography>
              )}
            </List>
          </Paper>
        </Grid>

        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Kullanıcı Film Talepleri
            </Typography>
            <DataGrid
              autoHeight
              rows={requests}
              getRowId={(row) => row.id}
              columns={[
                { field: 'id', headerName: 'ID', width: 80 },
                { field: 'title', headerName: 'Film Adı', flex: 1, minWidth: 220 },
                { field: 'username', headerName: 'Kullanıcı', width: 180 },
                { field: 'note', headerName: 'Not', flex: 1, minWidth: 240 },
                { field: 'createdAt', headerName: 'Tarih', width: 180, valueGetter: (p) => new Date(p.row.createdAt).toLocaleString() },
                {
                  field: 'status',
                  headerName: 'Durum',
                  width: 180,
                  sortable: false,
                  renderCell: (params) => {
                    const value: number = params.row.status;
                    const handleChange = async (e: any) => {
                      const newVal = Number(e.target.value);
                      await updateMovieRequestStatus(params.row.id, newVal);
                      setRequests(prev => prev.map(r => r.id === params.row.id ? { ...r, status: newVal } : r));
                    };
                    return (
                      <Select size="small" value={String(value)} onChange={handleChange} sx={{ width: 150 }}>
                        <MenuItem value={"0"}>Beklemede</MenuItem>
                        <MenuItem value={"1"}>Onaylandı</MenuItem>
                        <MenuItem value={"2"}>Reddedildi</MenuItem>
                        <MenuItem value={"3"}>Tamamlandı</MenuItem>
                      </Select>
                    );
                  }
                }
              ] as GridColDef[]}
              rowsPerPageOptions={[5, 10, 25]}
              initialState={{ pagination: { pageSize: 10 } }}
              localeText={trTR.components.MuiDataGrid.defaultProps.localeText}
              loading={reqLoading}
            />
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default AdminDashboard;


