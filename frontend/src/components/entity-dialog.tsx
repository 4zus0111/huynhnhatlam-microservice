"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { cloneElement, useEffect, useId, type ReactElement } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { RentalContract, ResourceType, Room, Tenant } from "@/lib/types";

const roomSchema = z.object({
  roomNumber: z.string().trim().min(1, "Nhập mã phòng"),
  roomType: z.string().trim().min(1, "Nhập loại phòng"),
  capacity: z.number().int("Sức chứa phải là số nguyên").min(1, "Tối thiểu 1 người"),
  price: z.number().min(0, "Giá thuê không được âm"),
  status: z.string().min(1),
});
const tenantSchema = z.object({
  fullName: z.string().trim().min(2, "Nhập họ tên người thuê"),
  phone: z.string().trim().min(8, "Số điện thoại chưa hợp lệ"),
  email: z.union([z.email("Email chưa hợp lệ"), z.literal("")]),
  identityNumber: z.string(),
  address: z.string(),
});
const contractSchema = z.object({
  roomId: z.number().int().min(1, "Chọn phòng"),
  tenantId: z.number().int().min(1, "Chọn người thuê"),
  startDate: z.string().min(1, "Chọn ngày bắt đầu"),
  endDate: z.string(),
  monthlyRent: z.number().min(0, "Tiền thuê không được âm"),
  deposit: z.number().min(0, "Tiền cọc không được âm"),
  status: z.string().min(1),
}).refine((value) => !value.endDate || value.endDate >= value.startDate, {
  path: ["endDate"], message: "Ngày kết thúc phải sau ngày bắt đầu",
});

type FormProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resource: ResourceType;
  entity?: Room | Tenant | RentalContract;
  rooms: Room[];
  tenants: Tenant[];
  onSave: (data: Record<string, string | number | null>) => Promise<void>;
  isSaving: boolean;
};

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  const id = useId();
  const field = cloneElement(children as ReactElement<{ id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string }>, {
    id,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
  });
  return <div className="grid gap-2"><Label htmlFor={id}>{label}</Label>{field}{error && <p id={`${id}-error`} className="text-xs text-destructive" role="alert">{error}</p>}</div>;
}

function RoomFields({ entity, save, busy }: { entity?: Room; save: FormProps["onSave"]; busy: boolean }) {
  const form = useForm<z.infer<typeof roomSchema>>({
    resolver: zodResolver(roomSchema),
    defaultValues: { roomNumber: entity?.roomNumber ?? "", roomType: entity?.roomType ?? "Phòng đơn", capacity: entity?.capacity ?? 1, price: entity?.price ?? 0, status: entity?.status ?? "AVAILABLE" },
  });
  useEffect(() => { form.reset({ roomNumber: entity?.roomNumber ?? "", roomType: entity?.roomType ?? "Phòng đơn", capacity: entity?.capacity ?? 1, price: entity?.price ?? 0, status: entity?.status ?? "AVAILABLE" }); }, [entity, form]);
  return <form className="grid gap-4" onSubmit={form.handleSubmit(async (data) => save(data))}>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Mã phòng" error={form.formState.errors.roomNumber?.message}><Input autoFocus placeholder="A01" {...form.register("roomNumber")} /></Field>
      <Field label="Loại phòng" error={form.formState.errors.roomType?.message}><Input placeholder="Phòng đơn, phòng gác..." {...form.register("roomType")} /></Field>
      <Field label="Sức chứa" error={form.formState.errors.capacity?.message}><Input type="number" min="1" {...form.register("capacity", { valueAsNumber: true })} /></Field>
      <Field label="Giá thuê / tháng" error={form.formState.errors.price?.message}><Input type="number" min="0" step="100000" {...form.register("price", { valueAsNumber: true })} /></Field>
      <Field label="Tình trạng"><select className="control" {...form.register("status")}><option value="AVAILABLE">Còn trống</option><option value="OCCUPIED">Đang thuê</option><option value="MAINTENANCE">Đang sửa chữa</option></select></Field>
    </div>
    <DialogFooter><Button type="submit" disabled={busy}>{busy ? "Đang lưu..." : "Lưu phòng"}</Button></DialogFooter>
  </form>;
}

function TenantFields({ entity, save, busy }: { entity?: Tenant; save: FormProps["onSave"]; busy: boolean }) {
  const form = useForm<z.infer<typeof tenantSchema>>({
    resolver: zodResolver(tenantSchema),
    defaultValues: { fullName: entity?.fullName ?? "", phone: entity?.phone ?? "", email: entity?.email ?? "", identityNumber: entity?.identityNumber ?? "", address: entity?.address ?? "" },
  });
  useEffect(() => { form.reset({ fullName: entity?.fullName ?? "", phone: entity?.phone ?? "", email: entity?.email ?? "", identityNumber: entity?.identityNumber ?? "", address: entity?.address ?? "" }); }, [entity, form]);
  return <form className="grid gap-4" onSubmit={form.handleSubmit(async (data) => save({ ...data, email: data.email || null, identityNumber: data.identityNumber || null, address: data.address || null }))}>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Họ và tên" error={form.formState.errors.fullName?.message}><Input autoFocus placeholder="Nguyễn Minh Anh" {...form.register("fullName")} /></Field>
      <Field label="Số điện thoại" error={form.formState.errors.phone?.message}><Input type="tel" placeholder="090 123 4567" {...form.register("phone")} /></Field>
      <Field label="Email" error={form.formState.errors.email?.message}><Input type="email" placeholder="ten@email.com" {...form.register("email")} /></Field>
      <Field label="CCCD / CMND"><Input {...form.register("identityNumber")} /></Field>
      <div className="sm:col-span-2"><Field label="Địa chỉ thường trú"><Input {...form.register("address")} /></Field></div>
    </div>
    <DialogFooter><Button type="submit" disabled={busy}>{busy ? "Đang lưu..." : "Lưu người thuê"}</Button></DialogFooter>
  </form>;
}

function ContractFields({ entity, rooms, tenants, save, busy }: { entity?: RentalContract; rooms: Room[]; tenants: Tenant[]; save: FormProps["onSave"]; busy: boolean }) {
  const form = useForm<z.infer<typeof contractSchema>>({
    resolver: zodResolver(contractSchema),
    defaultValues: { roomId: entity?.roomId ?? 0, tenantId: entity?.tenantId ?? 0, startDate: entity?.startDate ?? "", endDate: entity?.endDate ?? "", monthlyRent: entity?.monthlyRent ?? 0, deposit: entity?.deposit ?? 0, status: entity?.status ?? "ACTIVE" },
  });
  useEffect(() => { form.reset({ roomId: entity?.roomId ?? 0, tenantId: entity?.tenantId ?? 0, startDate: entity?.startDate ?? "", endDate: entity?.endDate ?? "", monthlyRent: entity?.monthlyRent ?? 0, deposit: entity?.deposit ?? 0, status: entity?.status ?? "ACTIVE" }); }, [entity, form]);
  return <form className="grid gap-4" onSubmit={form.handleSubmit(async (data) => save({ ...data, endDate: data.endDate || null }))}>
    {(rooms.length === 0 || tenants.length === 0) && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">Hãy thêm ít nhất một phòng và một người thuê trước khi lưu hợp đồng.</p>}
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Phòng" error={form.formState.errors.roomId?.message}><select className="control" {...form.register("roomId", { valueAsNumber: true })}><option value={0}>Chọn phòng</option>{rooms.map((room) => <option key={room.id} value={room.id}>{room.roomNumber} · {room.roomType}</option>)}</select></Field>
      <Field label="Người thuê" error={form.formState.errors.tenantId?.message}><select className="control" {...form.register("tenantId", { valueAsNumber: true })}><option value={0}>Chọn người thuê</option>{tenants.map((tenant) => <option key={tenant.id} value={tenant.id}>{tenant.fullName}</option>)}</select></Field>
      <Field label="Ngày bắt đầu" error={form.formState.errors.startDate?.message}><Input type="date" {...form.register("startDate")} /></Field>
      <Field label="Ngày kết thúc" error={form.formState.errors.endDate?.message}><Input type="date" {...form.register("endDate")} /></Field>
      <Field label="Tiền thuê / tháng" error={form.formState.errors.monthlyRent?.message}><Input type="number" min="0" step="100000" {...form.register("monthlyRent", { valueAsNumber: true })} /></Field>
      <Field label="Tiền đặt cọc" error={form.formState.errors.deposit?.message}><Input type="number" min="0" step="100000" {...form.register("deposit", { valueAsNumber: true })} /></Field>
      <Field label="Trạng thái"><select className="control" {...form.register("status")}><option value="ACTIVE">Đang hiệu lực</option><option value="ENDED">Đã kết thúc</option></select></Field>
    </div>
    <DialogFooter><Button type="submit" disabled={busy || rooms.length === 0 || tenants.length === 0}>{busy ? "Đang lưu..." : "Lưu hợp đồng"}</Button></DialogFooter>
  </form>;
}

export function EntityDialog({ open, onOpenChange, resource, entity, rooms, tenants, onSave, isSaving }: FormProps) {
  const label = resource === "room" ? "phòng" : resource === "tenant" ? "người thuê" : "hợp đồng";
  const title = `${entity ? "Cập nhật" : "Thêm"} ${label}`;
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
      <DialogHeader><DialogTitle className="text-xl">{title}</DialogTitle><DialogDescription>Thông tin sẽ được lưu vào dịch vụ quản lý {label}.</DialogDescription></DialogHeader>
      {resource === "room" && <RoomFields entity={entity as Room | undefined} save={onSave} busy={isSaving} />}
      {resource === "tenant" && <TenantFields entity={entity as Tenant | undefined} save={onSave} busy={isSaving} />}
      {resource === "contract" && <ContractFields entity={entity as RentalContract | undefined} rooms={rooms} tenants={tenants} save={onSave} busy={isSaving} />}
    </DialogContent>
  </Dialog>;
}
