import React, { useEffect, useState } from 'react';
import { Box, Typography, Grid, Paper } from '@mui/material';
import { Link } from 'react-router-dom';
import { Category } from '../types/Category';
import api from '../services/api';

const Categories: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.get<Category[]>('/categories');
        setCategories(res.data);
      } catch (error) {
        console.error('Kategori verisi alınamadı:', error);
      }
    };

    fetchData();
  }, []);

  return (
    <Box p={4}>
      <Typography variant="h4" gutterBottom>
        Kategoriler
      </Typography>

      <Grid container spacing={3}>
        {categories.map((cat) => (
          <Grid item xs={12} sm={6} md={4} key={cat.id}>
            <Link to={`/category/${cat.slug}`} style={{ textDecoration: 'none' }}>
              <Paper
                elevation={3}
                sx={{
                  padding: 2,
                  backgroundColor: '#f0f0f0', // Gri
                  textAlign: 'center',
                  '&:hover': {
                    backgroundColor: '#dcdcdc',
                    cursor: 'pointer',
                  },
                }}
              >
                <Typography variant="h6" color="textPrimary">
                  {cat.name}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {cat.movies?.length || 0} film
                </Typography>
              </Paper>
            </Link>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default Categories;
