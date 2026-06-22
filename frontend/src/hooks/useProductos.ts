import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/Axios';

export type Producto = {
  id: number;
  nombre: string;
  descripcion?: string;
  precio_base: number;
  stock_cantidad: number;
  disponible: boolean;
  imagenes_url?: string[];
  ingredientes?: { id: number; nombre: string; es_alergeno: boolean }[];
  categorias?: { id: number; nombre: string }[];
};

type ProductoListResponse = {
  items: Producto[];
  total: number;
  offset: number;
  limit: number;
  pages: number;
};

// =========================================================
// QUERY: Obtener productos
// =========================================================
export const useProductos = (offset: number = 0, limit: number = 10) => {
  return useQuery<ProductoListResponse>({
    queryKey: ['productos', { offset, limit }],
    queryFn: async () => {
      const res = await api.get(`/productos?limit=${limit}&offset=${offset}`);
      return res.data;
    },
    staleTime: 1000 * 60 * 2, // 2 minutos
  });
};

// =========================================================
// MUTATION: Crear producto
// =========================================================
export const useCrearProducto = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post('/productos', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['productos'] });
    },
  });
};

// =========================================================
// MUTATION: Actualizar producto
// =========================================================
export const useActualizarProducto = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const res = await api.put(`/productos/${id}`, data);
      return res.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['productos'] });
      queryClient.invalidateQueries({ queryKey: ['producto', variables.id] });
    },
  });
};

// =========================================================
// MUTATION: Eliminar producto
// =========================================================
export const useEliminarProducto = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/productos/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['productos'] });
    },
  });
};