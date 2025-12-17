import React, { useState, useEffect } from 'react';
import {
  Box,
  TextField,
  Button,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import { Movie } from '../types/Movie';
import { Category } from '../types/Category';
import api from '../services/api';

interface MovieFormProps {
  onSubmit: (movie: Omit<Movie, 'id'> | Movie) => void;
  onCancel: () => void;
  movie?: Movie;
}

const MovieForm: React.FC<MovieFormProps> = ({ movie, onSubmit, onCancel }) => {
  const [title, setTitle] = useState(movie?.title || '');
  const [description, setDescription] = useState(movie?.description || '');
  const [releaseYear, setReleaseYear] = useState(movie?.releaseYear?.toString() || '');
  const [director, setDirector] = useState(movie?.director || '');
  const [rating, setRating] = useState(movie?.rating?.toString() || '');
  const [imdbRating, setImdbRating] = useState(movie?.imdbRating?.toString() || '');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(movie?.categoryId || 0);

  useEffect(() => {
    // Eğer film varsa ve imageUrl'si varsa, önizleme için ayarla
    if (movie?.imageUrl) {
      const fullUrl = movie.imageUrl.startsWith('http') 
        ? movie.imageUrl 
        : `https://localhost:44353${movie.imageUrl}`;
      setImagePreview(fullUrl);
    }
  }, [movie]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await api.get<Category[]>('/categories');
        setCategories(response.data);
        if (movie?.categoryId) {
          setSelectedCategoryId(movie.categoryId);
        } else if (response.data.length > 0) {
          setSelectedCategoryId(response.data[0].id);
        }
      } catch (error) {
        console.error('Kategoriler yüklenirken hata:', error);
      }
    };

    fetchCategories();
  }, [movie]);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      alert('Film adı zorunludur');
      return;
    }

    let uploadedImageUrl = movie?.imageUrl || '';

    if (imageFile) {
      const formData = new FormData();
      formData.append('file', imageFile);

      try {
        const response = await api.post('/movies/upload', formData);
        uploadedImageUrl = response.data.imageUrl;
      } catch (error) {
        alert('Resim yüklenirken hata oluştu');
        return;
      }
    }

    const newMovie: Omit<Movie, 'id'> = {
      title: title.trim(),
      description: description.trim(),
      releaseYear: parseInt(releaseYear) || new Date().getFullYear(),
      director: director.trim(),
      rating: parseFloat(rating) || 0,
      imdbRating: imdbRating ? parseFloat(imdbRating) : undefined,
      imageUrl: uploadedImageUrl,
      categoryId: selectedCategoryId
    };

    onSubmit(movie ? { ...newMovie, id: movie.id } : newMovie);
  };

  return (
    <Box sx={{ p: 3, border: '1px solid #eee', borderRadius: 2, mb: 3 }}>
      <Typography variant="h6" gutterBottom>
        {movie ? 'Film Düzenle' : 'Yeni Film Ekle'}
      </Typography>
      
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextField
          label="Film Adı"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          fullWidth
        />

        <TextField
          label="Açıklama"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          multiline
          rows={4}
          fullWidth
        />

        <Box sx={{ display: 'flex', gap: 2 }}>
          <TextField
            label="Yayın Yılı"
            value={releaseYear}
            onChange={(e) => setReleaseYear(e.target.value)}
            type="number"
            fullWidth
          />

          <TextField
            label="Yönetmen"
            value={director}
            onChange={(e) => setDirector(e.target.value)}
            fullWidth
          />

          <TextField
            label="Puan"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            type="number"
            inputProps={{ step: 0.1, min: 0, max: 10 }}
            fullWidth
          />

          <TextField
            label="IMDb Puanı"
            value={imdbRating}
            onChange={(e) => setImdbRating(e.target.value)}
            type="number"
            inputProps={{ step: 0.1, min: 0, max: 10 }}
            fullWidth
          />
        </Box>

        <FormControl fullWidth>
          <InputLabel>Kategori</InputLabel>
          <Select
            value={selectedCategoryId}
            onChange={(e) => setSelectedCategoryId(Number(e.target.value))}
            label="Kategori"
          >
            {categories.map((category) => (
              <MenuItem key={category.id} value={category.id}>
                {category.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Box>
          <input
            accept="image/*"
            style={{ display: 'none' }}
            id="image-upload"
            type="file"
            onChange={handleImageChange}
          />
          <label htmlFor="image-upload">
            <Button variant="outlined" component="span">
              Film Afişi Seç
            </Button>
          </label>
          {imagePreview && (
            <Box sx={{ mt: 2 }}>
              <img 
                src={imagePreview} 
                alt="Film afişi önizleme" 
                style={{ maxWidth: '200px', maxHeight: '300px' }} 
              />
            </Box>
          )}
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 2 }}>
          <Button variant="outlined" onClick={onCancel}>
            İptal
          </Button>
          <Button variant="contained" onClick={handleSubmit}>
            {movie ? 'Güncelle' : 'Kaydet'}
          </Button>
        </Box>
      </Box>
    </Box>
  );
};

export default MovieForm;