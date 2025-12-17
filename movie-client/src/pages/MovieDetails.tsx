import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Movie } from '../types/Movie';
import { Box, Typography, Divider, List, ListItem, ListItemText, Stack, Grid, Paper, Chip, Avatar, ListItemAvatar, Rating } from '@mui/material';
import { getMovieComments } from '../services/api';

interface MovieDetailsProps {
  movies: Movie[];
}

const MovieDetails: React.FC<MovieDetailsProps> = ({ movies }) => {
  const { movieId } = useParams<{ movieId: string }>();
  const movie = movies.find(m => m.id === Number(movieId));
  const [comments, setComments] = useState<Array<{ username: string; comment: string; rating?: number }>>([]);

  const fetchComments = async () => {
    if (!movie) return;
    try {
      const res = await getMovieComments(movie.id);
      setComments(res.data || []);
    } catch {
      setComments([]);
    }
  };

  useEffect(() => {
    fetchComments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movie?.id]);

  

  if (!movie) {
    return (
      <Box sx={{ mt: 4, textAlign: 'center' }}>
        <Typography variant="h6" color="error">
          Film bulunamadı.
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ mt: 4 }}>
      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          {movie.imageUrl && (
            <Paper elevation={1} sx={{ overflow: 'hidden', borderRadius: 2 }}>
              <Box
                component="img"
                src={movie.imageUrl.startsWith('http') ? movie.imageUrl : `https://localhost:44353${movie.imageUrl}`}
                alt={movie.title}
                sx={{ width: '100%', display: 'block' }}
              />
            </Paper>
          )}
        </Grid>
        <Grid item xs={12} md={8}>
          <Paper elevation={1} sx={{ p: 3 }}>
            <Typography variant="h4" gutterBottom>
              {movie.title}
            </Typography>
            <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Rating value={(movie.rating ?? 0) / 2} precision={0.1} readOnly />
                <Typography variant="body2" color="text.secondary">{(movie.rating ?? 0).toFixed(1)}</Typography>
              </Stack>
              {movie.imdbRating != null && (
                <Chip label={`IMDb: ${Number(movie.imdbRating).toFixed(1)}`} color="warning" variant="filled" />
              )}
            </Stack>
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mb: 2 }}>
              {movie.director && <Chip label={`Yönetmen: ${movie.director}`} />}
              {movie.releaseYear && <Chip label={`Yıl: ${movie.releaseYear}`} />}
              {!!movie.category?.name && <Chip label={`Kategori: ${movie.category.name}`} />}
            </Stack>
            <Typography variant="body1" sx={{ whiteSpace: 'pre-line' }}>
              {movie.description}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      <Paper elevation={1} sx={{ mt: 4, p: 3 }}>
        <Typography variant="h6" gutterBottom>Yorumlar</Typography>
        <List>
          {comments.length === 0 && (
            <ListItem>
              <ListItemText primary="Henüz yorum yok." />
            </ListItem>
          )}
          {comments.map((c, idx) => (
            <ListItem key={idx} alignItems="flex-start" divider>
              <ListItemAvatar>
                <Avatar>{(c.username || '?').charAt(0).toUpperCase()}</Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Typography variant="subtitle2">{c.username}</Typography>
                    {typeof c.rating === 'number' && (
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <Rating value={c.rating / 2} precision={0.1} readOnly size="small" />
                        <Typography variant="caption">{c.rating.toFixed(1)}</Typography>
                      </Stack>
                    )}
                  </Stack>
                }
                secondary={c.comment}
              />
            </ListItem>
          ))}
        </List>
      </Paper>
    </Box>
  );
};

export default MovieDetails;
