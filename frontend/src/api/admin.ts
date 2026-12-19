import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { withQuery, type Center, type Hall, type Section, type Slot, type SlotFilters, type Trainer } from './catalog';
import type { UserProfile } from './auth';
import { apiGet, apiPatch, apiPost } from './client';
import type { MembershipPlan } from './memberships';

const adminList = <T>(name: string, path: string) => ({
  queryKey: ['admin', name],
  queryFn: () => apiGet<T>(path),
});

export const useAdminCenters = () => useQuery(adminList<Center[]>('centers', '/admin/centers'));
export const useAdminHalls = () => useQuery(adminList<Hall[]>('halls', '/admin/halls'));
export const useAdminTrainers = () => useQuery(adminList<Trainer[]>('trainers', '/admin/trainers'));
export const useAdminSections = () => useQuery(adminList<Section[]>('sections', '/admin/sections'));
export const useAdminCustomers = () => useQuery(adminList<UserProfile[]>('customers', '/admin/users'));
export const useAdminPlans = () => useQuery(adminList<MembershipPlan[]>('plans', '/admin/membership-plans'));
export const useAdminSlots = (filters: SlotFilters) =>
  useQuery({
    queryKey: ['admin', 'slots', filters],
    queryFn: () => apiGet<Slot[]>(withQuery('/admin/slots', { ...filters })),
  });

function useInvalidateCatalog() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin'] }),
      queryClient.invalidateQueries({ queryKey: ['catalog'] }),
      queryClient.invalidateQueries({ queryKey: ['plans'] }),
    ]);
}

export function useAdminCreate<T>(path: string) {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: (body: unknown) => apiPost<T>(path, body),
    onSuccess: invalidate,
  });
}

export function useAdminUpdate<T>(path: string) {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: Record<string, unknown> }) =>
      apiPatch<T>(`${path}/${id}`, changes),
    onSuccess: invalidate,
  });
}
