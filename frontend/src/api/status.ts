import { useQuery } from '@tanstack/react-query';
import { apiGet } from './client';

interface ReadyResponse {
  status: string;
}

export function useApiStatus() {
  return useQuery({
    queryKey: ['api-ready'],
    queryFn: () => apiGet<ReadyResponse>('/ready'),
    retry: false,
  });
}
