import { Movie } from './Movie';

export interface Category {
    id: number;
    name: string;
    slug: string;
    movies?: Movie[];  // Optional array of movies
}


