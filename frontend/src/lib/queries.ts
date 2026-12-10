import { useQuery } from "@tanstack/react-query";
import { contractApi, roomApi, tenantApi } from "@/lib/api";

export const queryKeys = {
  rooms: ["rooms"] as const,
  tenants: ["tenants"] as const,
  contracts: ["contracts"] as const,
};

export function useRooms() {
  return useQuery({ queryKey: queryKeys.rooms, queryFn: roomApi.list, staleTime: 30_000 });
}

export function useTenants() {
  return useQuery({ queryKey: queryKeys.tenants, queryFn: tenantApi.list, staleTime: 30_000 });
}

export function useContracts() {
  return useQuery({ queryKey: queryKeys.contracts, queryFn: contractApi.list, staleTime: 30_000 });
}
