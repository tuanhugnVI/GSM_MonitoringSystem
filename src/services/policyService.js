import { supabase } from './supabaseClient';

/**
 * Chính sách vận hành - một bản duy nhất áp cho toàn thành phố.
 *
 * Giá trị mặc định ở đây phải khớp với DEFAULT trong database/policy_schema.sql,
 * để giao diện vẫn dùng được khi chưa chạy migration hoặc khi mất mạng.
 */
export const DEFAULT_POLICY = {
  costPerKmVnd: 15000,
  revenuePerRideVnd: 80000,
  maxSurgeMultiplier: 2.0,
  minRoiPercent: 0,
  maxVehiclesPerDispatch: 40,
  mobilizationPackages: [
    { name: 'Tiêu chuẩn', vehicles: 10, subsidy_percent: 0 },
    { name: 'Tăng cường', vehicles: 25, subsidy_percent: 20 },
    { name: 'Khẩn cấp', vehicles: 40, subsidy_percent: 40 },
  ],
};

function fromRow(row) {
  return {
    costPerKmVnd: row.cost_per_km_vnd,
    revenuePerRideVnd: row.revenue_per_ride_vnd,
    maxSurgeMultiplier: Number(row.max_surge_multiplier),
    minRoiPercent: Number(row.min_roi_percent),
    maxVehiclesPerDispatch: row.max_vehicles_per_dispatch,
    mobilizationPackages: row.mobilization_packages || DEFAULT_POLICY.mobilizationPackages,
  };
}

export async function loadPolicy() {
  const { data, error } = await supabase
    .from('operation_policy').select('*').eq('id', 1).maybeSingle();

  if (error || !data) {
    // Chưa chạy policy_schema.sql thì dùng mặc định thay vì để giao diện vỡ.
    if (error) console.warn('[Policy] Không đọc được chính sách, dùng mặc định:', error.message);
    return DEFAULT_POLICY;
  }
  return fromRow(data);
}

export async function savePolicy(policy) {
  const { error } = await supabase.from('operation_policy').upsert({
    id: 1,
    cost_per_km_vnd: policy.costPerKmVnd,
    revenue_per_ride_vnd: policy.revenuePerRideVnd,
    max_surge_multiplier: policy.maxSurgeMultiplier,
    min_roi_percent: policy.minRoiPercent,
    max_vehicles_per_dispatch: policy.maxVehiclesPerDispatch,
    mobilization_packages: policy.mobilizationPackages,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'id' });

  return error;
}
