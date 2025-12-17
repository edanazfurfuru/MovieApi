import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Container, CircularProgress, Box, Typography } from '@mui/material';

import MovieForm from './components/MovieForm';
import Navbar from './components/Navbar';
import CategoryPage from './pages/CategoryPage';
import MovieList from './components/MovieList';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
// import ManageCategories from './pages/ManageCategories';
import AdminPanel from './pages/AdminPanel'; // Admin Panel eklendi
import MovieDetails from './pages/MovieDetails';

import { Movie } from './types/Movie';
import { Category } from './types/Category';
import api from './services/api';
import WatchedMoviesPage from './pages/WatchedMoviesPage';
import ProfilePage from './pages/ProfilePage';
import AdminDashboard from './pages/AdminDashboard';


// ProtectedRoute component
const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  requireAdmin?: boolean;
}> = ({ children, requireAdmin = false }) => {
  const token = localStorage.getItem('token');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  try {
    const decoded = JSON.parse(atob(token.split('.')[1]));
    const rawRoles = (
      decoded.role ||
      decoded.roles ||
      decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role']
    );
    const rolesArray = Array.isArray(rawRoles) ? rawRoles : rawRoles ? [rawRoles] : [];
    const isAdmin = rolesArray.includes('Admin');

    if (requireAdmin && !isAdmin) {
      return <Navigate to="/" replace />;
    }

    return <>{children}</>;
  } catch (error) {
    return <Navigate to="/login" replace />;
  }
};

// MovieFormPage
const MovieFormPage: React.FC<{
  onSubmit: (movie: Omit<Movie, 'id'>) => Promise<void>;
  onEdit?: (movie: Movie) => Promise<void>;
  movies: Movie[];
}> = ({ onSubmit, onEdit, movies }) => {
  const navigate = useNavigate();
  const { movieId } = useParams<{ movieId: string }>();
  const movie = movieId ? movies.find(m => m.id === parseInt(movieId)) : undefined;

  const handleSubmit = async (movieData: Omit<Movie, 'id'> | Movie) => {
    try {
      if (movie && onEdit) {
        await onEdit(movieData as Movie);
      } else {
        await onSubmit(movieData as Omit<Movie, 'id'>);
      }
      navigate('/categories');
    } catch (error) {
      console.error('Film kaydedilirken hata:', error);
    }
  };

  return (
    <MovieForm
      movie={movie}
      onSubmit={handleSubmit}
      onCancel={() => navigate('/categories')}
    />
  );
};

// MovieListWrapper
const MovieListWrapper: React.FC<{
  movies: Movie[];
  categories: Category[];
  onEditMovie: (movie: Movie) => Promise<void>;
  onDeleteMovie: (movieId: number) => Promise<void>;
  watchedMovieIds: number[];
}> = ({ movies, categories, onEditMovie, onDeleteMovie, watchedMovieIds }) => {
  const navigate = useNavigate();

  const handleEditClick = (movie: Movie) => {
    navigate(`/edit-movie/${movie.id}`);
  };

  return (
    <MovieList
      movies={movies}
      categories={categories}
      watchedMovieIds={watchedMovieIds}
      onEditMovie={handleEditClick}
      onDeleteMovie={onDeleteMovie}
      
    />
  );
};

// CategoryPageWrapper
const CategoryPageWrapper: React.FC<{
  categories: Category[];
  onEditMovie: (movie: Movie) => Promise<void>;
  onDeleteMovie: (movieId: number) => Promise<void>;
  watchedMovieIds: number[];
}> = ({ categories, onEditMovie, onDeleteMovie, watchedMovieIds }) => {
  const navigate = useNavigate();

  const handleEditClick = (movie: Movie) => {
    navigate(`/edit-movie/${movie.id}`);
  };

  return (
    <CategoryPage
      categories={categories}
      watchedMovieIds={watchedMovieIds}
      onEditMovie={handleEditClick}
      onDeleteMovie={onDeleteMovie}
    />
  );
};

// Ana Component
const App: React.FC = () => {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [watchedMovieIds, setWatchedMovieIds] = useState<number[]>([]);
  const [, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchInitialData = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const [categoriesResponse, moviesResponse, watchedResponse] = await Promise.all([
          api.get<Category[]>('/categories'),
          api.get<Movie[]>('/movies'),
          api.get<Movie[]>('/movies/watched'),
        ]);

        setCategories(categoriesResponse.data);
        setMovies(moviesResponse.data);
        setWatchedMovieIds(watchedResponse.data.map(m => m.id));
      } else {
        const [categoriesResponse, moviesResponse] = await Promise.all([
          api.get<Category[]>('/categories'),
          api.get<Movie[]>('/movies'),
        ]);

        setCategories(categoriesResponse.data);
        setMovies(moviesResponse.data);
        setWatchedMovieIds([]);
      }

      setError('');
    } catch (err: any) {
      console.error('Veri yükleme hatası:', err);
      setError(`Veriler yüklenirken bir hata oluştu: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  // AdminPanel veya başka yerlerden film eklendi/güncellendiğinde yenile
  useEffect(() => {
    const handler = () => fetchInitialData();
    window.addEventListener('moviesUpdated', handler);
    return () => window.removeEventListener('moviesUpdated', handler);
  }, []);

  // İzlenmiş filmler listesi değiştiğinde sadece onu yenile
  useEffect(() => {
    const handler = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;
      try {
        const watchedResponse = await api.get<Movie[]>('/movies/watched');
        setWatchedMovieIds(watchedResponse.data.map(m => m.id));
      } catch {}
    };
    window.addEventListener('watchedUpdated', handler);
    return () => window.removeEventListener('watchedUpdated', handler);
  }, []);

  const handleAddMovie = async (movieData: Omit<Movie, 'id'>) => {
    try {
      const response = await api.post<Movie>('/movies', movieData);
      setMovies([...movies, response.data]);
      setError('');
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 409) {
        setError('Aynı başlıkta bir film zaten var. Lütfen farklı bir başlık kullanın.');
      } else if (status === 400) {
        setError(err?.response?.data || 'Geçersiz istek. Lütfen alanları kontrol edin.');
      } else {
        setError(`Film eklenirken hata: ${err.message}`);
      }
      throw err;
    }
  };

  const handleEditMovie = async (movie: Movie) => {
    try {
      await api.put(`/movies/${movie.id}`, movie);
      setMovies(movies.map(m => (m.id === movie.id ? movie : m)));
      setError('');
    } catch (err: any) {
      setError(`Film güncellenirken hata: ${err.message}`);
      throw err;
    }
  };

  const handleDeleteMovie = async (movieId: number) => {
    try {
      await api.delete(`/movies/${movieId}`);
      setMovies(movies.filter(m => m.id !== movieId));
      setError('');
    } catch (err: any) {
      setError(`Film silinirken hata: ${err.message}`);
    }
  };

  // Bir film puanlandığında ortalamayı güncelle
  const handleMovieRated = (movieId: number, averageRating: number) => {
    setMovies(prev => prev.map(m => m.id === movieId ? { ...m, rating: averageRating } : m));
  };

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh" flexDirection="column">
        <CircularProgress size={40} />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Veriler yükleniyor...
        </Typography>
      </Box>
    );
  }

  return (
    <Router>
      <div>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/"
            element={
              <Navigate to="/categories" replace />
            }
          />

          <Route
            path="/categories"
            element={
              <ProtectedRoute>
                <>
                  <Navbar categories={categories} setCategories={setCategories} />
                  <Container>
                    <MovieListWrapper
                      movies={movies}
                      categories={categories}
                      onEditMovie={handleEditMovie}
                      onDeleteMovie={handleDeleteMovie}
                      watchedMovieIds={watchedMovieIds}
                    />
                  </Container>
                </>
              </ProtectedRoute>
            }
          />

          <Route
            path="/category/:categorySlug"
            element={
              <ProtectedRoute>
                <>
                  <Navbar categories={categories} setCategories={setCategories} />
                  <Container>
                    <CategoryPageWrapper
                      categories={categories}
                      onEditMovie={handleEditMovie}
                      onDeleteMovie={handleDeleteMovie}
                      watchedMovieIds={watchedMovieIds}
                    />
                  </Container>
                </>
              </ProtectedRoute>
            }
          />



          <Route
            path="/edit-movie/:movieId"
            element={
              <ProtectedRoute>
                <>
                  <Navbar categories={categories} setCategories={setCategories} />
                  <Container>
                    <MovieFormPage onSubmit={handleAddMovie} onEdit={handleEditMovie} movies={movies} />
                  </Container>
                </>
              </ProtectedRoute>
            }
          />

          {/* Yeni eklendi: Film detay sayfası */}
          <Route
            path="/movies/:movieId"
            element={
              <ProtectedRoute>
                <>
                  <Navbar categories={categories} setCategories={setCategories} />
                  <Container>
                    <MovieDetails movies={movies} />
                  </Container>
                </>
              </ProtectedRoute>
            }
          />

          {/* Admin Panel */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requireAdmin>
                <>
                  <Navbar categories={categories} setCategories={setCategories} />
                  <Container>
                    <AdminPanel />
                  </Container>
                </>
              </ProtectedRoute>
            }
          />

          {/* Admin Dashboard */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute requireAdmin>
                <>
                  <Navbar categories={categories} setCategories={setCategories} />
                  <Container>
                    <AdminDashboard />
                  </Container>
                </>
              </ProtectedRoute>
            }
          />

          {/* Profil */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <>
                  <Navbar categories={categories} setCategories={setCategories} />
                  <Container>
                    <ProfilePage />
                  </Container>
                </>
              </ProtectedRoute>
            }
          />

          {/* 404 */}
          <Route path="*" element={<Navigate to="/" />} />
          <Route
  path="/watched-movies"
  element={
    <ProtectedRoute>
      <>
        <Navbar categories={categories} setCategories={setCategories} />
        <Container>
          <WatchedMoviesPage onMovieRated={handleMovieRated} />
        </Container>
      </>
    </ProtectedRoute>
  }
/>
        </Routes>
      </div>
    </Router>
  );
};

export default App;
