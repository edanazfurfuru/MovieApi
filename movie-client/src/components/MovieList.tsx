import React, { useState } from 'react';
import { Grid, TablePagination, Box } from '@mui/material';
import MovieCard from './MovieCard';
import { Movie } from '../types/Movie';
import { Category } from '../types/Category';

interface MovieListProps {
  movies: Movie[];
  categories: Category[];
  watchedMovieIds: number[];  // İzlenen film id'leri listesi
  onEditMovie: (movie: Movie) => void;
  onDeleteMovie: (movieId: number) => void;
  onRateMovie?: (movieId: number, rating: number) => Promise<void>;
}

const MovieList: React.FC<MovieListProps> = ({
  movies,
  categories,
  watchedMovieIds,
  onEditMovie,
  onDeleteMovie,
  onRateMovie,
}) => {
  // Pagination states
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(8);

  const handleChangePage = (
    event: React.MouseEvent<HTMLButtonElement> | null,
    newPage: number
  ) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  // Sadece bu sayfadaki filmleri al
  const paginatedMovies = movies.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  return (
    <Box sx={{ mt: 4 }}>
      <Grid container spacing={3}>
        {paginatedMovies.map((movie) => (
          <Grid item xs={12} sm={6} md={4} lg={3} key={movie.id}>
            <MovieCard
              movie={movie}
              categories={categories}
              isWatched={watchedMovieIds?.includes(movie.id) ?? false}  // güvenlik kontrolü
              onEdit={onEditMovie}
              onDelete={onDeleteMovie}
              onRate={onRateMovie}
            />
          </Grid>
        ))}
      </Grid>

      <TablePagination
        component="div"
        count={movies.length}
        page={page}
        onPageChange={handleChangePage}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        rowsPerPageOptions={[4, 8, 12]}
        labelRowsPerPage="Sayfa başına film:"
        labelDisplayedRows={({ from, to, count }) => `${from}-${to} / ${count !== -1 ? count : `en az ${to}`}`}
        getItemAriaLabel={(type) => {
          switch (type) {
            case 'first':
              return 'İlk sayfa';
            case 'last':
              return 'Son sayfa';
            case 'next':
              return 'Sonraki sayfa';
            case 'previous':
              return 'Önceki sayfa';
            default:
              return '';
          }
        }}
        showFirstButton
        showLastButton
        sx={{ mt: 4 }}
      />
    </Box>
  );
};

export default MovieList;
