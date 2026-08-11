"""Xác thực điều phối viên cho Agent API.

Không có lớp này thì bất kỳ ai biết URL cũng gọi được /agent/propose và đốt
sạch quota Groq, dù giao diện đã có trang đăng nhập.

Cách xác minh: gửi token sang endpoint /auth/v1/user của Supabase. So với việc
tự giải mã JWT bằng JWT secret, cách này không phụ thuộc thuật toán ký (Supabase
đang chuyển dần từ HS256 sang khoá bất đối xứng) và không cần cấu hình thêm
secret nào. Đổi lại là một lượt gọi mạng ~100ms mỗi request - không đáng kể so
với 6-30 giây mà bản thân Agent chạy.
"""
import os

import requests
from fastapi import Header, HTTPException

# Chấp nhận cả tên có tiền tố VITE_ vì frontend và backend dùng chung file .env.
SUPABASE_URL = (
    os.environ.get("SUPABASE_URL") or os.environ.get("VITE_SUPABASE_URL") or ""
).rstrip("/")
SUPABASE_ANON_KEY = (
    os.environ.get("SUPABASE_ANON_KEY") or os.environ.get("VITE_SUPABASE_ANON_KEY") or ""
)

# Mặc định BẬT. Fail-closed: quên cấu hình thì API bị khoá, chứ không phải mở
# toang. Chỉ đặt "false" khi chạy thử local.
REQUIRE_AUTH = os.environ.get("REQUIRE_AUTH", "true").strip().lower() != "false"


async def require_operator(authorization: str = Header(default="")):
    """FastAPI dependency: chặn request không kèm phiên đăng nhập hợp lệ."""
    if not REQUIRE_AUTH:
        return None

    if not SUPABASE_URL or not SUPABASE_ANON_KEY:
        raise HTTPException(
            status_code=500,
            detail="Thiếu SUPABASE_URL/SUPABASE_ANON_KEY nên không xác thực được. "
                   "Đặt REQUIRE_AUTH=false nếu cố ý chạy không xác thực.",
        )

    token = authorization.removeprefix("Bearer ").strip()
    if not token:
        raise HTTPException(status_code=401, detail="Thiếu token đăng nhập.")

    try:
        resp = requests.get(
            f"{SUPABASE_URL}/auth/v1/user",
            headers={"apikey": SUPABASE_ANON_KEY, "Authorization": f"Bearer {token}"},
            timeout=10,
        )
    except requests.RequestException as e:
        raise HTTPException(status_code=503, detail=f"Không liên hệ được Supabase: {e}")

    if resp.status_code != 200:
        raise HTTPException(status_code=401, detail="Phiên đăng nhập không hợp lệ hoặc đã hết hạn.")

    return resp.json()
