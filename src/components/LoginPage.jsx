import React, { useState } from 'react';
import { LogIn, Loader2, AlertCircle } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

/**
 * Trang đăng nhập cho Điều phối viên.
 *
 * Hệ thống này dành cho admin nội bộ, không phải khách vãng lai: toàn bộ ứng
 * dụng nằm sau cổng đăng nhập, và RLS phía Supabase chặn mọi truy vấn khi chưa
 * có phiên hợp lệ (xem database/rls_policies.sql).
 */
export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      // Không tiết lộ email nào tồn tại hay không - chỉ báo chung một thông điệp.
      setErrorMsg(
        error.message === 'Invalid login credentials'
          ? 'Email hoặc mật khẩu không đúng.'
          : `Không đăng nhập được: ${error.message}`
      );
      setIsSubmitting(false);
      return;
    }
    // Đăng nhập thành công: AuthGate lắng nghe onAuthStateChange và tự chuyển
    // sang ứng dụng, nên ở đây không cần làm gì thêm.
  };

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-[#f9f9f9] px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="font-headline-md text-3xl font-bold text-[#006c49] tracking-tight">
            GSM Command Center
          </div>
          <p className="text-sm text-gray-500 mt-2">
            Trung tâm điều phối đội xe điện
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4"
        >
          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-gray-600 mb-1.5">
              Email điều phối viên
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#006c49] focus:ring-1 focus:ring-[#006c49] transition"
              placeholder="dieuphoi@xanhsm.vn"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-semibold text-gray-600 mb-1.5">
              Mật khẩu
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#006c49] focus:ring-1 focus:ring-[#006c49] transition"
              placeholder="••••••••"
            />
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-2 bg-[#006c49] text-white font-bold text-sm py-2.5 rounded-xl hover:bg-[#005a3d] disabled:opacity-60 disabled:cursor-not-allowed transition"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Đang đăng nhập...
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                Đăng nhập
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-gray-400 mt-4">
          Tài khoản do quản trị viên cấp trong Supabase.
        </p>
      </div>
    </div>
  );
}
