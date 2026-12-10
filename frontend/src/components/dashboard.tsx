"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertCircle, ArrowUpRight, Building2,
  FileText, House, LayoutDashboard, Menu,
  Pencil, Plus, Search, Trash2, Users, Wallet, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { EntityDialog } from "@/components/entity-dialog";
import { contractApi, getApiError, roomApi, tenantApi, type ContractPayload, type RoomPayload, type TenantPayload } from "@/lib/api";
import { queryKeys, useContracts, useRooms, useTenants } from "@/lib/queries";
import { useUiStore } from "@/stores/ui-store";
import type { RentalContract, ResourceType, Room, Section, Tenant } from "@/lib/types";

const navItems: { key: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "overview", label: "Tổng quan", icon: LayoutDashboard },
  { key: "rooms", label: "Phòng trọ", icon: House },
  { key: "tenants", label: "Người thuê", icon: Users },
  { key: "contracts", label: "Hợp đồng", icon: FileText },
];

const sectionCopy: Record<Section, { title: string; subtitle: string; resource?: ResourceType }> = {
  overview: { title: "Tổng quan", subtitle: "Theo dõi tình hình vận hành khu trọ của bạn." },
  rooms: { title: "Phòng trọ", subtitle: "Quản lý phòng, giá thuê và tình trạng hiện tại.", resource: "room" },
  tenants: { title: "Người thuê", subtitle: "Thông tin liên hệ và hồ sơ người đang thuê.", resource: "tenant" },
  contracts: { title: "Hợp đồng", subtitle: "Thời hạn thuê, tiền cọc và trạng thái hợp đồng.", resource: "contract" },
};

const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const dateFormat = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "short", year: "numeric" });
const emptyRooms: Room[] = [];
const emptyTenants: Tenant[] = [];
const emptyContracts: RentalContract[] = [];
const money = (value?: number | null) => value == null ? "—" : currency.format(value);
const date = (value?: string | null) => value ? dateFormat.format(new Date(`${value}T00:00:00`)) : "Không thời hạn";

function statusLabel(status?: string | null, kind: "room" | "contract" = "room") {
  const key = status?.toUpperCase();
  if (key === "ACTIVE") return kind === "contract" ? "Đang hiệu lực" : "Đang thuê";
  if (key === "OCCUPIED") return "Đang thuê";
  if (key === "MAINTENANCE") return "Đang sửa";
  if (key === "ENDED" || key === "EXPIRED" || key === "TERMINATED") return "Đã kết thúc";
  return "Còn trống";
}

function Status({ value, kind = "room" }: { value?: string | null; kind?: "room" | "contract" }) {
  const key = value?.toUpperCase();
  const positive = ["AVAILABLE", "VACANT", "OCCUPIED", "ACTIVE"].includes(key ?? "");
  const negative = ["MAINTENANCE", "ENDED", "EXPIRED"].includes(key ?? "");
  return <Badge variant="outline" className={`status-badge ${positive ? "status-good" : negative ? "status-muted" : "status-warn"}`}><span className="status-dot" />{statusLabel(value, kind)}</Badge>;
}

function Metric({ label, value, hint, icon: Icon, tone = "mint" }: { label: string; value: string | number; hint: string; icon: typeof House; tone?: "mint" | "blue" | "amber" | "violet" }) {
  return <Card className="metric-card"><CardContent className="flex items-start justify-between gap-3 p-5">
    <div><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-[1.7rem] font-semibold leading-none tracking-tight">{value}</p><p className="mt-3 text-xs text-muted-foreground">{hint}</p></div>
    <span className={`metric-icon metric-${tone}`}><Icon aria-hidden="true" /></span>
  </CardContent></Card>;
}

function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><Building2 aria-hidden="true" /></span><h3>{title}</h3><p>{text}</p>{action}</div>;
}

export function Dashboard() {
  const section = useUiStore((state) => state.section);
  const setSection = useUiStore((state) => state.setSection);
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const setSidebarOpen = useUiStore((state) => state.setSidebarOpen);
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<{ resource: ResourceType; entity?: Room | Tenant | RentalContract } | null>(null);
  const [deleting, setDeleting] = useState<{ resource: ResourceType; id: number; name: string } | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const queryClient = useQueryClient();
  const roomsQuery = useRooms();
  const tenantsQuery = useTenants();
  const contractsQuery = useContracts();
  const rooms = roomsQuery.data ?? emptyRooms;
  const tenants = tenantsQuery.data ?? emptyTenants;
  const contracts = contractsQuery.data ?? emptyContracts;

  const saveMutation = useMutation({
    mutationFn: async ({ resource, entity, data }: { resource: ResourceType; entity?: Room | Tenant | RentalContract; data: Record<string, string | number | null> }) => {
      const id = entity?.id;
      if (resource === "room") return id ? roomApi.update(id, data as RoomPayload) : roomApi.create(data as RoomPayload);
      if (resource === "tenant") return id ? tenantApi.update(id, data as TenantPayload) : tenantApi.create(data as TenantPayload);
      return id ? contractApi.update(id, data as ContractPayload) : contractApi.create(data as ContractPayload);
    },
    onSuccess: async (_result, variables) => {
      await Promise.all([queryClient.invalidateQueries({ queryKey: queryKeys.rooms }), queryClient.invalidateQueries({ queryKey: queryKeys.tenants }), queryClient.invalidateQueries({ queryKey: queryKeys.contracts })]);
      toast.success(variables.entity ? "Đã cập nhật thông tin" : "Đã thêm dữ liệu mới");
      setEditor(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ resource, id }: { resource: ResourceType; id: number }) => resource === "room" ? roomApi.delete(id) : resource === "tenant" ? tenantApi.delete(id) : contractApi.delete(id),
    onSuccess: async () => {
      await Promise.all([queryClient.invalidateQueries({ queryKey: queryKeys.rooms }), queryClient.invalidateQueries({ queryKey: queryKeys.tenants }), queryClient.invalidateQueries({ queryKey: queryKeys.contracts })]);
      toast.success("Đã xóa dữ liệu");
      setDeleting(null);
    },
    onError: (error) => toast.error(getApiError(error)),
  });

  const copy = sectionCopy[section];
  const filteredRooms = useMemo(() => rooms.filter((room) => `${room.roomNumber} ${room.roomType} ${statusLabel(room.status)}`.toLowerCase().includes(search.toLowerCase())), [rooms, search]);
  const filteredTenants = useMemo(() => tenants.filter((tenant) => `${tenant.fullName} ${tenant.phone} ${tenant.email ?? ""}`.toLowerCase().includes(search.toLowerCase())), [tenants, search]);
  const filteredContracts = useMemo(() => contracts.filter((contract) => `${rooms.find((room) => room.id === contract.roomId)?.roomNumber ?? ""} ${tenants.find((tenant) => tenant.id === contract.tenantId)?.fullName ?? ""}`.toLowerCase().includes(search.toLowerCase())), [contracts, rooms, tenants, search]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const openCreate = (resource: ResourceType) => setEditor({ resource });
  const openEdit = (resource: ResourceType, entity: Room | Tenant | RentalContract) => setEditor({ resource, entity });
  const submitEditor = async (data: Record<string, string | number | null>) => {
    if (!editor) return;
    try { await saveMutation.mutateAsync({ ...editor, data }); }
    catch (error) { toast.error(getApiError(error)); }
  };
  const openDelete = (resource: ResourceType, id: number, name: string) => setDeleting({ resource, id, name });

  const content = section === "overview"
    ? <Overview rooms={rooms} tenants={tenants} contracts={contracts} serviceErrors={[roomsQuery.error, tenantsQuery.error, contractsQuery.error].filter((error): error is Error => error !== null)} onRetry={() => { roomsQuery.refetch(); tenantsQuery.refetch(); contractsQuery.refetch(); }} onCreate={openCreate} onNavigate={setSection} onEdit={openEdit} onDelete={openDelete} />
    : <ResourceList section={section} rooms={filteredRooms} tenants={filteredTenants} contracts={filteredContracts} allRooms={rooms} allTenants={tenants} isLoading={section === "rooms" ? roomsQuery.isLoading : section === "tenants" ? tenantsQuery.isLoading : contractsQuery.isLoading} error={section === "rooms" ? roomsQuery.error : section === "tenants" ? tenantsQuery.error : contractsQuery.error} search={search} onEdit={openEdit} onDelete={openDelete} onCreate={() => openCreate(copy.resource!)} onRetry={() => section === "rooms" ? roomsQuery.refetch() : section === "tenants" ? tenantsQuery.refetch() : contractsQuery.refetch()} />;

  return <div className="app-frame">
    {sidebarOpen && <button className="mobile-scrim" aria-label="Đóng menu" onClick={() => setSidebarOpen(false)} />}
    <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
      <div className="brand"><span className="brand-mark"><House aria-hidden="true" /></span><span><strong>Nhà Mình</strong><small>QUẢN LÝ NHÀ TRỌ</small></span><button className="mobile-close" aria-label="Đóng menu" onClick={() => setSidebarOpen(false)}><X /></button></div>
      <div className="property-switch"><div className="property-avatar">NM</div><span className="min-w-0 flex-1"><strong>Khu trọ của bạn</strong><small>{rooms.length} phòng</small></span></div>
      <p className="nav-caption">KHÔNG GIAN LÀM VIỆC</p>
      <nav className="side-nav" aria-label="Điều hướng chính">
        {navItems.map(({ key, label, icon: Icon }) => <button key={key} className={`nav-link ${section === key ? "nav-active" : ""}`} onClick={() => setSection(key)} aria-current={section === key ? "page" : undefined}><Icon size={18} aria-hidden="true" /><span>{label}</span>{key === "rooms" && <span className="nav-count">{rooms.length}</span>}</button>)}
      </nav>
      <div className="sidebar-foot"><div className="help-card"><span className="help-dot" /><div><strong>Quản lý nhà trọ</strong><small>Không gian làm việc</small></div></div><div className="profile-row"><span className="profile-avatar">QT</span><span className="min-w-0 flex-1 text-left"><strong>Quản trị viên</strong><small>Chủ nhà</small></span></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="flex items-center gap-3"><Button variant="ghost" size="icon" className="mobile-menu" aria-label="Mở menu" onClick={() => setSidebarOpen(true)}><Menu /></Button><div className="breadcrumbs"><span>Nhà Mình</span><span>/</span><strong>{copy.title}</strong></div></div><div className="topbar-actions"><label className="global-search"><Search size={16} aria-hidden="true" /><Input ref={searchRef} aria-label="Tìm kiếm dữ liệu" placeholder="Tìm phòng, người thuê..." value={search} onChange={(event) => setSearch(event.target.value)} /><kbd>⌘ K</kbd></label><span className="topbar-avatar">QT</span></div></header>
      <div className="page-container"><div className="page-heading"><div><h1>{copy.title}</h1><p>{copy.subtitle}</p></div>{copy.resource && <Button className="primary-action" onClick={() => openCreate(copy.resource!)}><Plus size={17} />Thêm {copy.resource === "room" ? "phòng" : copy.resource === "tenant" ? "người thuê" : "hợp đồng"}</Button>}</div>{content}</div>
    </main>

    {editor && <EntityDialog open onOpenChange={(open) => { if (!open) setEditor(null); }} resource={editor.resource} entity={editor.entity} rooms={rooms} tenants={tenants} onSave={submitEditor} isSaving={saveMutation.isPending} />}
    <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => { if (!open) setDeleting(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Xóa dữ liệu này?</AlertDialogTitle><AlertDialogDescription>{deleting ? `“${deleting.name}” sẽ bị xóa. Hành động này không thể hoàn tác.` : ""}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={deleteMutation.isPending}>Hủy</AlertDialogCancel><AlertDialogAction disabled={deleteMutation.isPending} onClick={() => deleting && deleteMutation.mutate(deleting)} className="bg-destructive text-white hover:bg-destructive/90">{deleteMutation.isPending ? "Đang xóa..." : "Xóa"}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}

function Overview({ rooms, tenants, contracts, onCreate, onNavigate, onEdit, onDelete, serviceErrors, onRetry }: {
  rooms: Room[]; tenants: Tenant[]; contracts: RentalContract[]; onCreate: (resource: ResourceType) => void;
  onNavigate: (section: Section) => void; onEdit: (resource: ResourceType, entity: Room | Tenant | RentalContract) => void;
  onDelete: (resource: ResourceType, id: number, name: string) => void;
  serviceErrors: Error[]; onRetry: () => void;
}) {
  const activeContracts = contracts.filter((contract) => contract.status?.toUpperCase() === "ACTIVE");
  const occupied = rooms.filter((room) => room.status?.toUpperCase() === "OCCUPIED").length;
  const occupancy = rooms.length ? Math.round(occupied / rooms.length * 100) : 0;
  const monthlyIncome = activeContracts.reduce((sum, contract) => sum + Number(contract.monthlyRent || 0), 0);
  return <div className="overview-content">
    {serviceErrors.length > 0 && <div className="service-warning" role="alert"><AlertCircle size={18} /><div><strong>Một số số liệu chưa tải được</strong><p>{getApiError(serviceErrors[0])}</p></div><Button variant="outline" size="sm" onClick={onRetry}>Thử kết nối lại</Button></div>}
    <section className="welcome-panel"><div><div className="welcome-date">Không gian quản lý của bạn</div><h2>Tổng quan khu trọ</h2><p>Các thông tin vận hành được cập nhật từ ba dịch vụ của bạn.</p></div><div className="welcome-mark" aria-hidden="true"><Building2 /></div></section>
    <section className="metric-grid" aria-label="Chỉ số khu trọ">
      <Metric label="Tổng số phòng" value={rooms.length} hint={`${Math.max(rooms.length - occupied, 0)} phòng còn trống`} icon={House} tone="mint" />
      <Metric label="Đang có người thuê" value={occupied} hint={`${occupancy}% công suất phòng`} icon={Users} tone="blue" />
      <Metric label="Người thuê" value={tenants.length} hint="Hồ sơ trong hệ thống" icon={Building2} tone="violet" />
      <Metric label="Thu nhập dự kiến" value={money(monthlyIncome)} hint="Từ hợp đồng còn hiệu lực" icon={Wallet} tone="amber" />
    </section>
    <section className="overview-grid">
      <Card className="data-card"><div className="card-heading"><div><h3>Tình trạng phòng</h3><p>Theo dõi công suất khu trọ</p></div><Button variant="ghost" size="sm" onClick={() => onNavigate("rooms")}>Tất cả phòng <ArrowUpRight size={14} /></Button></div><CardContent className="occupancy-content"><div className="occupancy-ring" style={{ "--occupancy": `${occupancy}%` } as React.CSSProperties}><div><strong>{occupancy}%</strong><span>đang thuê</span></div></div><div className="occupancy-legend"><div><span className="legend-mark legend-occupied" /><span>Đang thuê</span><strong>{occupied}</strong></div><div><span className="legend-mark legend-available" /><span>Còn trống</span><strong>{Math.max(rooms.length - occupied, 0)}</strong></div><div><span className="legend-mark legend-maintenance" /><span>Đang sửa</span><strong>{rooms.filter((room) => room.status?.toUpperCase() === "MAINTENANCE").length}</strong></div></div></CardContent></Card>
      <Card className="data-card"><div className="card-heading"><div><h3>Thao tác nhanh</h3><p>Quản lý thông tin thường dùng</p></div></div><CardContent className="quick-actions"><button onClick={() => onCreate("room")}><span className="quick-icon quick-mint"><House /></span><span><strong>Thêm phòng mới</strong><small>Tạo hồ sơ phòng trọ</small></span><ArrowUpRight size={16} /></button><button onClick={() => onCreate("tenant")}><span className="quick-icon quick-blue"><Users /></span><span><strong>Thêm người thuê</strong><small>Lưu thông tin khách thuê</small></span><ArrowUpRight size={16} /></button><button onClick={() => onCreate("contract")}><span className="quick-icon quick-amber"><FileText /></span><span><strong>Tạo hợp đồng</strong><small>Lập hợp đồng thuê mới</small></span><ArrowUpRight size={16} /></button></CardContent></Card>
    </section>
    <section className="data-card recent-card"><div className="card-heading"><div><h3>Hợp đồng gần đây</h3><p>Các hợp đồng mới nhất trong hệ thống</p></div><Button variant="ghost" size="sm" onClick={() => onNavigate("contracts")}>Xem tất cả <ArrowUpRight size={14} /></Button></div><div className="table-wrap"><table className="data-table"><thead><tr><th>NGƯỜI THUÊ</th><th>PHÒNG</th><th>THỜI HẠN</th><th>TIỀN THUÊ</th><th>TRẠNG THÁI</th><th><span className="sr-only">Thao tác</span></th></tr></thead><tbody>{contracts.slice().sort((a, b) => b.id - a.id).slice(0, 5).map((contract) => <tr key={contract.id}><td><PersonCell name={tenants.find((tenant) => tenant.id === contract.tenantId)?.fullName ?? `Người thuê #${contract.tenantId}`} meta="Hợp đồng thuê" /></td><td className="font-medium">{rooms.find((room) => room.id === contract.roomId)?.roomNumber ?? `Phòng #${contract.roomId}`}</td><td>{date(contract.startDate)} – {date(contract.endDate)}</td><td className="font-semibold text-foreground">{money(contract.monthlyRent)}</td><td><Status value={contract.status} kind="contract" /></td><td><RowActions onEdit={() => onEdit("contract", contract)} onDelete={() => onDelete("contract", contract.id, `Hợp đồng #${contract.id}`)} /></td></tr>)}</tbody></table>{contracts.length === 0 && <EmptyState title="Chưa có hợp đồng" text="Tạo hợp đồng đầu tiên để theo dõi thời hạn và tiền thuê." action={<Button onClick={() => onCreate("contract")}><Plus />Tạo hợp đồng</Button>} />}</div></section>
  </div>;
}

function PersonCell({ name, meta }: { name: string; meta: string }) {
  const initials = name.split(/\s+/).slice(-2).map((part) => part[0]).join("").toUpperCase();
  return <div className="person-cell"><span className="person-avatar">{initials}</span><span><strong>{name}</strong><small>{meta}</small></span></div>;
}

function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return <div className="row-actions"><Button variant="ghost" size="icon-sm" aria-label="Chỉnh sửa" onClick={onEdit}><Pencil size={15} /></Button><Button variant="ghost" size="icon-sm" aria-label="Xóa" className="delete-action" onClick={onDelete}><Trash2 size={15} /></Button></div>;
}

function ResourceList({ section, rooms, tenants, contracts, allRooms, allTenants, isLoading, error, search, onEdit, onDelete, onCreate, onRetry }: {
  section: Section; rooms: Room[]; tenants: Tenant[]; contracts: RentalContract[]; allRooms: Room[]; allTenants: Tenant[];
  isLoading: boolean; error: Error | null; search: string; onEdit: (resource: ResourceType, entity: Room | Tenant | RentalContract) => void;
  onDelete: (resource: ResourceType, id: number, name: string) => void; onCreate: () => void; onRetry: () => void;
}) {
  const isRooms = section === "rooms";
  const isTenants = section === "tenants";
  const label = isRooms ? "phòng" : isTenants ? "người thuê" : "hợp đồng";
  const items = isRooms ? rooms : isTenants ? tenants : contracts;
  return <Card className="list-card"><div className="list-toolbar"><div><strong>{items.length} {label}</strong><span>{search ? " kết quả phù hợp" : " trong danh sách"}</span></div><span className="source-note">Nguồn dữ liệu: API</span></div>
    {error ? <div className="service-error"><AlertCircle /><div><strong>Chưa lấy được dữ liệu</strong><p>{getApiError(error)}</p></div><Button variant="outline" onClick={onRetry}>Thử lại</Button></div> : isLoading ? <div className="loading-rows"><span /><span /><span /><span /></div> : items.length === 0 ? <EmptyState title={search ? "Không tìm thấy dữ liệu" : `Chưa có ${label}`} text={search ? "Thử đổi từ khóa tìm kiếm." : "Bắt đầu bằng cách thêm thông tin đầu tiên vào hệ thống."} action={!search && <Button onClick={onCreate}><Plus />Thêm {label}</Button>} /> : <div className="table-wrap"><table className="data-table"><thead>{isRooms ? <tr><th>PHÒNG</th><th>LOẠI PHÒNG</th><th>SỨC CHỨA</th><th>GIÁ THUÊ</th><th>TRẠNG THÁI</th><th><span className="sr-only">Thao tác</span></th></tr> : isTenants ? <tr><th>NGƯỜI THUÊ</th><th>SỐ ĐIỆN THOẠI</th><th>EMAIL</th><th>CCCD / CMND</th><th>ĐỊA CHỈ</th><th><span className="sr-only">Thao tác</span></th></tr> : <tr><th>NGƯỜI THUÊ</th><th>PHÒNG</th><th>THỜI HẠN</th><th>TIỀN THUÊ / THÁNG</th><th>TRẠNG THÁI</th><th><span className="sr-only">Thao tác</span></th></tr>}</thead><tbody>
      {isRooms && rooms.map((room) => <tr key={room.id}><td><PersonCell name={room.roomNumber} meta={`Phòng #${room.id}`} /></td><td>{room.roomType}</td><td>{room.capacity ?? "—"} người</td><td className="font-semibold text-foreground">{money(room.price)}</td><td><Status value={room.status} /></td><td><RowActions onEdit={() => onEdit("room", room)} onDelete={() => onDelete("room", room.id, `Phòng ${room.roomNumber}`)} /></td></tr>)}
      {isTenants && tenants.map((tenant) => <tr key={tenant.id}><td><PersonCell name={tenant.fullName} meta={`Hồ sơ #${tenant.id}${tenant.activeContractCount ? ` · ${tenant.activeContractCount} hợp đồng` : ""}`} /></td><td>{tenant.phone}</td><td>{tenant.email || "—"}</td><td>{tenant.identityNumber || "—"}</td><td className="max-w-48 truncate">{tenant.address || "—"}</td><td><RowActions onEdit={() => onEdit("tenant", tenant)} onDelete={() => onDelete("tenant", tenant.id, tenant.fullName)} /></td></tr>)}
      {!isRooms && !isTenants && contracts.map((contract) => <tr key={contract.id}><td><PersonCell name={allTenants.find((tenant) => tenant.id === contract.tenantId)?.fullName ?? `Người thuê #${contract.tenantId}`} meta={`Hợp đồng #${contract.id}`} /></td><td className="font-medium">{allRooms.find((room) => room.id === contract.roomId)?.roomNumber ?? `Phòng #${contract.roomId}`}</td><td>{date(contract.startDate)} – {date(contract.endDate)}</td><td className="font-semibold text-foreground">{money(contract.monthlyRent)}</td><td><Status value={contract.status} kind="contract" /></td><td><RowActions onEdit={() => onEdit("contract", contract)} onDelete={() => onDelete("contract", contract.id, `Hợp đồng #${contract.id}`)} /></td></tr>)}
    </tbody></table></div>}
    {!error && !isLoading && items.length > 0 && <div className="table-footer"><span>Đang hiển thị {items.length} {label}</span><span>Cập nhật theo dữ liệu dịch vụ</span></div>}
  </Card>;
}
