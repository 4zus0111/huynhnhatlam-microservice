export type Room = {
  id: number;
  roomNumber: string;
  roomType: string;
  capacity: number | null;
  price: number;
  status: string | null;
};

export type Tenant = {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  identityNumber: string | null;
  address: string | null;
  activeContractCount?: number;
};

export type RentalContract = {
  id: number;
  roomId: number;
  tenantId: number;
  startDate: string;
  endDate: string | null;
  monthlyRent: number;
  deposit: number | null;
  status: string | null;
};

export type ResourceType = "room" | "tenant" | "contract";
export type Section = "overview" | "rooms" | "tenants" | "contracts";
