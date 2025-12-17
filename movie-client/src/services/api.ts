import axios from 'axios';

const api = axios.create({
  baseURL: 'https://localhost:44353/api'
});

// Request interceptor - adds auth token
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // FormData için içerik tipini otomatik belirle
    if (config.data instanceof FormData) {
      const headers: any = config.headers || {};
      delete headers['Content-Type'];
      delete headers['content-type'];
      config.headers = headers;
    }
    return config;
  },
  error => {
    return Promise.reject(error);
  }
);

// Response interceptor - handles unauthorized responses
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      // Eğer zaten login sayfasındaysak yeniden yönlendirme yapma
      if (currentPath !== '/login') {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
// İzlediğini işaretle
export const markMovieWatched = (movieId: number) =>
  api.post(`/movies/watched/${movieId}`);

// İzlediğin filmleri getir
export const getWatchedMovies = () =>
  api.get('/movies/watched');

// Filme puan ver
export const rateMovie = (movieId: number, rating?: number, comment?: string) =>
  api.post(`/movies/${movieId}/rate`, { rating, comment });

// Yorumları getir (kullanıcı adıyla birlikte)
export const getMovieComments = (movieId: number) =>
  api.get(`/movies/${movieId}/comments`);

// Profile endpoints
export const getMe = () => api.get('/profile/me');
export const updateUsername = (username: string) => api.put('/profile/username', { username });
export const changePassword = (currentPassword: string, newPassword: string) =>
  api.put('/profile/password', { currentPassword, newPassword });
export const uploadAvatar = (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/profile/avatar', formData);
};

// Movie request endpoints
export interface MovieRequestDto {
  id: number;
  title: string;
  note?: string | null;
  status: number; // 0: Pending, 1: Approved, 2: Rejected, 3: Fulfilled
  createdAt: string;
  userId?: number;
  username?: string;
}

export const createMovieRequest = (title: string, note?: string) =>
  api.post('/requests', { title, note });

export const getMyMovieRequests = () =>
  api.get<MovieRequestDto[]>('/requests/me');

export const getAdminMovieRequests = () =>
  api.get<MovieRequestDto[]>('/admin/requests');

export const updateMovieRequestStatus = (id: number, status: number) =>
  api.put(`/admin/requests/${id}/status`, { status });

// Admin stats
export const getAdminStats = (top: number = 5) => api.get(`/admin/stats?top=${top}`);

export default api; 