import React, { useEffect, useState } from 'react';
import { Movie } from '../types/Movie';
import { Category } from '../types/Category';
import api from '../services/api';
import MovieList from '../components/MovieList';
import { rateMovie } from '../services/api';
import { Container, Typography, Box, CircularProgress, Alert } from '@mui/material';

interface WatchedMoviesPageProps {
  onMovieRated?: (movieId: number, averageRating: number) => void;
}

const WatchedMoviesPage: React.FC<WatchedMoviesPageProps> = ({ onMovieRated }) => {
  const [watchedMovies, setWatchedMovies] = useState<Movie[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchWatchedMovies = async () => {
    setLoading(true);
    try {
      const [moviesRes, categoriesRes] = await Promise.all([
        api.get<Movie[]>('/movies/watched'),
        api.get<Category[]>('/categories')
      ]);
      setWatchedMovies(moviesRes.data);
      setCategories(categoriesRes.data);
      setError('');
    } catch (err: any) {
      setError('İzleme listesi yüklenirken hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWatchedMovies();
  }, []);

  if (loading) {
    return (
      <Box textAlign="center" mt={4}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (watchedMovies.length === 0) {
    return <Typography>Henüz izlediğiniz film yok.</Typography>;
  }

  return (
    <Container>
      <MovieList
        movies={watchedMovies}
        categories={categories}
        watchedMovieIds={watchedMovies.map(m => m.id)} // Burada ekledik
        onEditMovie={() => {}}
        onDeleteMovie={() => {}}
        onRateMovie={async (movieId, rating) => {
          const res = await rateMovie(movieId, rating);
          const average = res?.data?.averageRating ?? rating;
          if (onMovieRated) onMovieRated(movieId, average);
          // Ortalama güncellensin diye listeyi yenile
          fetchWatchedMovies();
        }}
      />
    </Container>
  );
};

export default WatchedMoviesPage;
