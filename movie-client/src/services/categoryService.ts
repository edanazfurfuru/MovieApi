import api from './api';
import { Category } from '../types/Category';

export const fetchCategories = async () => {
  const res = await api.get<Category[]>('/categories'); // küçük harf ve çoğul endpoint
  return res.data;
};

export const addCategory = async (payload: Pick<Category, 'name' | 'slug'>) => {
  const res = await api.post<Category>('/categories', payload); // küçük harf endpoint
  return res.data;
};
// categoriesService'e ekle:
export const getCategoryBySlug = async (slug: string) => {
  const res = await api.get<Category[]>(`/categories?slug=${slug}`);
  return res.data[0];
};
