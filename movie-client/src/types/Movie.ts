export interface Movie {
  id: number;
  title: string;
  description: string;
  releaseYear: number;
  director: string;
  rating: number;
  imdbRating?: number;
  imageUrl?: string;
  categoryId: number;
  category?: {
    id: number;
    name: string;
    slug?: string;
  };
} 