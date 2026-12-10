import axios from "axios";
import type { RentalContract, Room, Tenant } from "@/lib/types";

export type RoomPayload = Omit<Room, "id">;
export type TenantPayload = Omit<Tenant, "id">;
export type ContractPayload = Omit<RentalContract, "id">;

const api = (baseURL: string) =>
  axios.create({ baseURL, headers: { "Content-Type": "application/json" }, timeout: 10000 });

const roomsApi = api(process.env.NEXT_PUBLIC_ROOM_API_URL ?? "http://localhost:8081/api");
const tenantsApi = api(process.env.NEXT_PUBLIC_TENANT_API_URL ?? "http://localhost:8082/api");
const contractsApi = api(process.env.NEXT_PUBLIC_CONTRACT_API_URL ?? "http://localhost:8083/api");

export const roomApi = {
  list: async () => (await roomsApi.get<Room[]>("/rooms")).data,
  create: async (payload: RoomPayload) => (await roomsApi.post<Room>("/rooms", payload)).data,
  update: async (id: number, payload: RoomPayload) => (await roomsApi.put<Room>(`/rooms/${id}`, payload)).data,
  delete: async (id: number) => roomsApi.delete(`/rooms/${id}`),
};

export const tenantApi = {
  list: async () => (await tenantsApi.get<Tenant[]>("/tenants")).data,
  create: async (payload: TenantPayload) => (await tenantsApi.post<Tenant>("/tenants", payload)).data,
  update: async (id: number, payload: TenantPayload) => (await tenantsApi.put<Tenant>(`/tenants/${id}`, payload)).data,
  delete: async (id: number) => tenantsApi.delete(`/tenants/${id}`),
};

export const contractApi = {
  list: async () => (await contractsApi.get<RentalContract[]>("/contracts")).data,
  create: async (payload: ContractPayload) => (await contractsApi.post<RentalContract>("/contracts", payload)).data,
  update: async (id: number, payload: ContractPayload) => (await contractsApi.put<RentalContract>(`/contracts/${id}`, payload)).data,
  delete: async (id: number) => contractsApi.delete(`/contracts/${id}`),
};

export function getApiError(error: unknown) {
  if (axios.isAxiosError<{ message?: string; detail?: string; title?: string }>(error)) {
    return error.response?.data?.message ?? error.response?.data?.detail ?? error.response?.data?.title ?? (error.code === "ECONNABORTED"
      ? "Kết nối quá thời gian. Hãy thử lại."
      : "Không thể kết nối dịch vụ. Kiểm tra service và cấu hình API.");
  }
  return "Đã có lỗi xảy ra. Vui lòng thử lại.";
}
