# Nhà Mình — quản lý nhà trọ

Frontend Next.js kết nối ba backend service:

| Dữ liệu | API mặc định |
| --- | --- |
| Phòng trọ | `http://localhost:8081/api/rooms` |
| Người thuê | `http://localhost:8082/api/tenants` |
| Hợp đồng | `http://localhost:8083/api/contracts` |

## Chạy ứng dụng

1. Khởi động MySQL và tạo database `room_db`, `tenant_db` và `contract_db`.
2. Chạy mỗi backend service trong một terminal riêng bằng `./mvnw spring-boot:run` tại thư mục service.
3. Tại thư mục `frontend`, tạo file `.env.local` từ `.env.local.example` nếu cần đổi URL API.
4. Cài dependency và chạy giao diện:

   ```bash
   npm install
   npm run dev
   ```

   Mở `http://localhost:3000`.

Các URL API đọc từ `NEXT_PUBLIC_ROOM_API_URL`, `NEXT_PUBLIC_TENANT_API_URL` và `NEXT_PUBLIC_CONTRACT_API_URL`. Mỗi giá trị là URL gốc kết thúc bằng `/api`.

## Tính năng

- Dashboard tổng quan số phòng, người thuê, công suất và doanh thu hợp đồng đang hiệu lực.
- CRUD phòng, hồ sơ người thuê và hợp đồng thuê.
- Tìm kiếm theo dữ liệu ở trang đang mở, thông báo trạng thái tải/lỗi/rỗng và xác nhận trước khi xóa.
- TanStack Query quản lý cache và làm mới dữ liệu sau mutation; Axios gọi từng service; Zod và React Hook Form kiểm tra biểu mẫu.

Frontend chạy ở `localhost:3000`; backend hiện bật CORS cho origin này.
