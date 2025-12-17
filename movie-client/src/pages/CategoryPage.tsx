import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  CircularProgress,
  Alert,
  Typography,
} from '@mui/material';
import MovieList from '../components/MovieList';
import { Movie } from '../types/Movie';
import { Category } from '../types/Category';
import api from '../services/api';

interface CategoryPageProps {
  categories: Category[];
  onEditMovie: (movie: Movie) => void;
  onDeleteMovie: (movieId: number) => void;
  watchedMovieIds: number[];
}

const CategoryPage: React.FC<CategoryPageProps> = ({
  categories,
  onEditMovie,
  onDeleteMovie,
  watchedMovieIds,
}) => {
  const { categorySlug } = useParams<{ categorySlug: string }>();
  const navigate = useNavigate();

  const [category, setCategory] = useState<Category | null>(null);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Kategori bilgisini al
  useEffect(() => {
    if (!categorySlug) {
      setError('Kategori belirtilmedi');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    api.get<Category>(`/categories/byslug/${categorySlug}`)
      .then(res => {
        setCategory(res.data);
      })
      .catch(() => {
        setError(`"${categorySlug}" kategorisi bulunamadı`);
        setCategory(null);
        setMovies([]);
        setIsLoading(false);
        setTimeout(() => navigate('/categories'), 3000);
      });
  }, [categorySlug, navigate]);

  // Filmleri al
  useEffect(() => {
    if (!category) return;

    setIsLoading(true);
    setError(null);

    api.get(`/categories/byslug/${categorySlug}/movies`)
      .then(res => {
        setMovies(res.data.data);
      })
      .catch(() => {
        setError('Filmler yüklenirken hata oluştu.');
        setMovies([]);
      })
      .finally(() => setIsLoading(false));
  }, [category, categorySlug]);

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" mt={4}>
        <CircularProgress size={24} sx={{ mr: 2 }} />
        <Typography variant="body1">Yükleniyor...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ my: 2 }}>
        {error}
        {!category && (
          <Typography variant="body2" sx={{ mt: 1 }}>
            Ana sayfaya yönlendiriliyorsunuz...
          </Typography>
        )}
      </Alert>
    );
  }

  if (!category) {
    return (
      <Box display="flex" justifyContent="center" mt={4}>
        <Typography variant="h6" color="error">
          Kategori bulunamadı
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        {category.name}
      </Typography>

      {movies.length === 0 ? (
        <Typography variant="body1" sx={{ mt: 2, textAlign: 'center' }}>
          Bu kategoride henüz film bulunmuyor.
        </Typography>
      ) : (
        <MovieList
          movies={movies}
          categories={categories}
          watchedMovieIds={watchedMovieIds}
          onEditMovie={onEditMovie}
          onDeleteMovie={onDeleteMovie}
        />
      )}
    </Box>
  );
};

export default CategoryPage;
