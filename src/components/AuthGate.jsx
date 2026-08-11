import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import LoginPage from './LoginPage';

/**
 * Cổng xác thực bọc toàn bộ ứng dụng.
 *
 * Quan trọng: App chỉ được mount SAU khi đăng nhập thành công. Nhờ vậy
 * dataSimulator (khởi động trong useEffect của App) không chạy và không ghi gì
 * vào Supabase khi chưa có phiên hợp lệ.
 */
export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    // Phiên được lưu ở localStorage nên tải lại trang vẫn giữ đăng nhập.
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setIsCheckingSession(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  if (isCheckingSession) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#f9f9f9]">
        <Loader2 className="w-6 h-6 animate-spin text-[#006C7A]" />
      </div>
    );
  }

  if (!session) {
    return <LoginPage />;
  }

  return children({
    user: session.user,
    onSignOut: () => supabase.auth.signOut(),
  });
}
