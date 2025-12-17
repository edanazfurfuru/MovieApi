import React, { useState, useEffect } from 'react';
import {
  Card,
  CardMedia,
  CardContent,
  Typography,
  CardActions,
  IconButton,
  Tooltip,
  Box,
  Rating,
  Chip,
  Stack,
  Button,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import PersonIcon from '@mui/icons-material/Person';
import AddIcon from '@mui/icons-material/Add';
import { Movie } from '../types/Movie';
import { Category } from '../types/Category';
import { useNavigate } from 'react-router-dom';
import { markMovieWatched, rateMovie } from '../services/api';

interface MovieCardProps {
  movie: Movie;
  categories: Category[];
  isWatched: boolean;
  onMarkWatched?: (movieId: number) => Promise<void>;
  onEdit?: (movie: Movie) => void;
  onDelete?: (movieId: number) => void;
  onRate?: (movieId: number, rating: number) => Promise<void>;
}

const getFullImageUrl = (url: string) =>
  url.startsWith('http') ? url : `https://localhost:44353${url}`;

const MovieCard: React.FC<MovieCardProps> = ({
  movie,
  categories,
  isWatched,
  onMarkWatched,
  onEdit,
  onDelete,
  onRate,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isWatchedLocal, setIsWatchedLocal] = useState(false);
  const [ratingDialogOpen, setRatingDialogOpen] = useState(false);
  const [ratingStars, setRatingStars] = useState<number | null>(null); // 0-5 arası
  const [ratingComment, setRatingComment] = useState<string>('');
  const [averageRatingLocal, setAverageRatingLocal] = useState<number | undefined>(undefined);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);

  const category = categories.find((c) => c.id === movie.categoryId);
  const navigate = useNavigate();

  // Admin kontrolü
  const token = localStorage.getItem('token');
  let isAdmin = false;
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      isAdmin = payload.role?.includes('Admin');
    } catch {
      isAdmin = false;
    }
  }

  const handleMarkAsWatched = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Kartın tıklanmasını engelle

    if (isWatched) {
      return;
    }

    if (!onMarkWatched) {
      alert('İşlem yapılamıyor.');
      return;
    }

    setLoading(true);
    try {
      await onMarkWatched(movie.id);
    } catch (error) {
      alert('İzleme listesine eklenirken hata oluştu.');
      console.error(error);
    }
    setLoading(false);
  };

  const handleAddToWatchedAndAskRating = async (e: React.MouseEvent) => {
    e.stopPropagation();
    // Eğer zaten izlendiyse tekrar işaretleme yapma, sadece uyarı ver ve puanlama penceresini aç
    if (isWatched || isWatchedLocal) {
      setWarningMessage('Bu film zaten izlenmiş. Yalnızca puan verebilirsiniz.');
      setRatingDialogOpen(true);
      return;
    }
    setLoading(true);
    try {
      await markMovieWatched(movie.id);
      setIsWatchedLocal(true);
      setWarningMessage(null);
      setRatingDialogOpen(true);
    } catch (err) {
      // no-op
    }
    setLoading(false);
  };

  const handleSubmitRating = async () => {
    const numericRating = ratingStars != null ? ratingStars * 2 : undefined; // 0-10 ya da undefined
    try {
      const res = await rateMovie(movie.id, numericRating, ratingComment?.trim() || undefined);
      if (numericRating != null) {
        const avg = res?.data?.averageRating ?? numericRating;
        setAverageRatingLocal(avg);
        const evt = new CustomEvent('movieRated', { detail: { movieId: movie.id, averageRating: avg } });
        window.dispatchEvent(evt);
      }
    } catch (err) {
      // ignore errors
    } finally {
      setRatingDialogOpen(false);
      setRatingComment('');
    }
  };

  return (
    <Card
      sx={{
        maxWidth: 280,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        transition: 'transform 0.2s, box-shadow 0.2s',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 8px 16px rgba(0,0,0,0.2)',
        },
        borderRadius: 2,
        overflow: 'hidden',
        cursor: 'pointer',
      }}
      onClick={() => navigate(`/movies/${movie.id}`)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <Box sx={{ position: 'relative' }}>
        <CardMedia
          component="img"
          height="350"
          image={
            movie.imageUrl
              ? getFullImageUrl(movie.imageUrl)
              : 'https://dummyimage.com/280x350/cccccc/000000&text=No+Image'
          }
          alt={movie.title}
          sx={{
            transition: 'transform 0.3s',
            ...(isHovered && {
              transform: 'scale(1.05)',
            }),
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: isHovered
              ? 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.4) 50%, rgba(0,0,0,0.2) 100%)'
              : 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0) 100%)',
            transition: 'background 0.3s',
          }}
        />

        <Chip
          label={category?.name || 'Kategorisiz'}
          sx={{
            position: 'absolute',
            top: 12,
            right: 12,
            bgcolor: 'rgba(255,255,255,0.9)',
            fontWeight: 500,
            fontSize: '0.85rem',
          }}
        />

        <Box
          sx={{
            position: 'absolute',
            top: 12,
            left: 12,
            bgcolor: 'rgba(255,255,255,0.9)',
            borderRadius: 2,
            padding: '4px 8px',
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
          }}
        >
          <Rating value={((averageRatingLocal ?? movie.rating ?? 0)) / 2} precision={0.1} readOnly size="small" />
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {(averageRatingLocal ?? movie.rating ?? 0).toFixed(1)}
          </Typography>
        </Box>

        {movie.imdbRating != null && (
          <Box
            sx={{
              position: 'absolute',
              bottom: 12,
              left: 12,
              bgcolor: 'rgba(255,215,0,0.95)',
              borderRadius: 2,
              padding: '2px 6px',
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#000' }}>
              IMDb
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#000' }}>
              {Number(movie.imdbRating).toFixed(1)}
            </Typography>
          </Box>
        )}
      </Box>

      <CardContent sx={{ flexGrow: 1, pb: 0 }}>
        <Typography
          variant="h6"
          component="div"
          sx={{
            fontWeight: 600,
            mb: 1,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            lineHeight: 1.2,
            minHeight: '2.4em',
          }}
        >
          {movie.title}
        </Typography>

        <Stack spacing={1}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <PersonIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
            <Typography variant="body2" color="text.secondary" noWrap>
              {movie.director}
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CalendarTodayIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
            <Typography variant="body2" color="text.secondary">
              {movie.releaseYear}
            </Typography>
          </Box>
        </Stack>

        <Tooltip title={movie.description} arrow placement="top">
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              mt: 1,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              cursor: 'help',
              minHeight: '2.5em',
            }}
          >
            {movie.description}
          </Typography>
        </Tooltip>
      </CardContent>

      <CardActions
        sx={{
          justifyContent: 'flex-end',
          p: 1,
          gap: 1,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {isAdmin && onEdit && (
          <Tooltip title="Düzenle">
            <IconButton
              onClick={() => onEdit(movie)}
              size="small"
              sx={{
                color: 'primary.main',
                bgcolor: 'rgba(25, 118, 210, 0.08)',
                '&:hover': {
                  bgcolor: 'rgba(25, 118, 210, 0.15)',
                },
              }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
        {isAdmin && onDelete && (
          <Tooltip title="Sil">
            <IconButton
              onClick={() => onDelete(movie.id)}
              size="small"
              sx={{
                color: 'error.main',
                bgcolor: 'rgba(211, 47, 47, 0.08)',
                '&:hover': {
                  bgcolor: 'rgba(211, 47, 47, 0.15)',
                },
              }}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}

        {/* İzleme listesi / + butonu (izlendiyse uyarı + puanlama) */}
        <Tooltip title={isWatched || isWatchedLocal ? 'Tekrar puan ver' : 'İzledim olarak işaretle ve puan ver'}>
          <span>
            <IconButton
              color="primary"
              size="small"
              onClick={handleAddToWatchedAndAskRating}
              disabled={loading}
              sx={{
                bgcolor: 'rgba(25, 118, 210, 0.08)',
                '&:hover': { bgcolor: 'rgba(25, 118, 210, 0.15)' }
              }}
            >
              {loading ? <CircularProgress size={16} /> : <AddIcon fontSize="small" />}
            </IconButton>
          </span>
        </Tooltip>
      </CardActions>

      {/* Rating Dialog */}
      <Dialog open={ratingDialogOpen} onClose={() => { setRatingDialogOpen(false); setWarningMessage(null); }} onClick={(e) => e.stopPropagation()}>
        <DialogTitle>Puan ver</DialogTitle>
        <DialogContent>
          {warningMessage && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              {warningMessage}
            </Alert>
          )}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1 }}>
            <Rating
              value={ratingStars}
              onChange={(_e, value) => setRatingStars(value)}
              precision={0.5}
            />
            <Typography variant="body2">{ratingStars ? (ratingStars * 2).toFixed(1) : '—'}</Typography>
          </Box>
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Yorum (opsiyonel)</Typography>
            <textarea
              value={ratingComment}
              onChange={(e) => setRatingComment(e.target.value)}
              placeholder="Bu film hakkında ne düşünüyorsunuz?"
              style={{
                width: '100%',
                minHeight: 80,
                padding: 8,
                borderRadius: 8,
                border: '1px solid #ddd',
                resize: 'vertical',
                fontFamily: 'inherit',
                fontSize: 14
              }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRatingDialogOpen(false)}>İptal</Button>
          <Button variant="contained" onClick={handleSubmitRating} disabled={ratingStars == null && !ratingComment.trim()}>Kaydet</Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
};

export default MovieCard;
