// Cấu hình runtime của frontend.
//
// Mọi địa chỉ phụ thuộc môi trường phải khai báo ở đây, không hardcode trong
// component. Khi deploy chỉ cần đặt biến VITE_* lúc build là chạy được, không
// phải sửa code.
//
// Lưu ý: Vite nhúng biến VITE_* vào bundle lúc BUILD, không đọc lúc chạy. Đổi
// biến thì phải build lại.

// URL của FastAPI Agent server. Mặc định trỏ localhost để `npm run dev` chạy
// được ngay mà không cần cấu hình gì.
export const AGENT_API_URL =
  import.meta.env.VITE_AGENT_API_URL || 'http://localhost:8000';
