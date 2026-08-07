import { supabase, isSupabaseConfigured } from '../lib/supabase';

// Rich Mock Dataset for XANH SM GSM Control Center (Hà Nội)
const MOCK_ZONES = [
  { id: 'HK-1', h3_index: '88309b28b1ffff', name: 'Hoàn Kiếm 1', district: 'Hoàn Kiếm', lat: 21.0285, lng: 105.8542, supply: 14, demand: 24, deficit: 10, status: 'critical' },
  { id: 'HK-2', h3_index: '88309b28b3ffff', name: 'Hoàn Kiếm 2', district: 'Hoàn Kiếm', lat: 21.0335, lng: 105.8500, supply: 12, demand: 26, deficit: 14, status: 'critical' },
  { id: 'HBT-1', h3_index: '88309b28b5ffff', name: 'Hai Bà Trưng 1', district: 'Hai Bà Trưng', lat: 21.0125, lng: 105.8550, supply: 18, demand: 22, deficit: 4, status: 'watch' },
  { id: 'HBT-2', h3_index: '88309b28b7ffff', name: 'Hai Bà Trưng 2', district: 'Hai Bà Trưng', lat: 21.0080, lng: 105.8480, supply: 15, demand: 24, deficit: 9, status: 'deficit' },
  { id: 'CG-1', h3_index: '88309b28d1ffff', name: 'Cầu Giấy 1', district: 'Cầu Giấy', lat: 21.0360, lng: 105.7830, supply: 20, demand: 4, deficit: -16, status: 'adequate' },
  { id: 'CG-2', h3_index: '88309b28d3ffff', name: 'Cầu Giấy 2', district: 'Cầu Giấy', lat: 21.0300, lng: 105.7920, supply: 18, demand: 8, deficit: -10, status: 'adequate' },
  { id: 'BD-1', h3_index: '88309b28e1ffff', name: 'Ba Đình 1', district: 'Ba Đình', lat: 21.0380, lng: 105.8250, supply: 16, demand: 12, deficit: -4, status: 'adequate' },
  { id: 'BD-2', h3_index: '88309b28e3ffff', name: 'Ba Đình 2', district: 'Ba Đình', lat: 21.0310, lng: 105.8320, supply: 14, demand: 15, deficit: 1, status: 'watch' },
  { id: 'DD-1', h3_index: '88309b28f1ffff', name: 'Đống Đa 1', district: 'Đống Đa', lat: 21.0180, lng: 105.8280, supply: 15, demand: 18, deficit: 3, status: 'watch' },
  { id: 'DD-2', h3_index: '88309b28f3ffff', name: 'Đống Đa 2', district: 'Đống Đa', lat: 21.0120, lng: 105.8200, supply: 12, demand: 14, deficit: 2, status: 'adequate' },
  { id: 'TH-1', h3_index: '88309b28a1ffff', name: 'Tây Hồ 1', district: 'Tây Hồ', lat: 21.0650, lng: 105.8150, supply: 19, demand: 4, deficit: -15, status: 'adequate' },
  { id: 'TH-2', h3_index: '88309b28a3ffff', name: 'Tây Hồ 2', district: 'Tây Hồ', lat: 21.0580, lng: 105.8280, supply: 15, demand: 6, deficit: -9, status: 'adequate' }
];

const MOCK_GRAPH_EDGES = [
  { id: 1, source_zone_id: 'CG-1', target_zone_id: 'HK-1', distance_km: 7.2, base_eta_minutes: 22, is_adjacent: false },
  { id: 2, source_zone_id: 'TH-1', target_zone_id: 'HK-1', distance_km: 5.8, base_eta_minutes: 18, is_adjacent: false },
  { id: 3, source_zone_id: 'BD-1', target_zone_id: 'HK-1', distance_km: 3.5, base_eta_minutes: 12, is_adjacent: true },
  { id: 4, source_zone_id: 'HK-2', target_zone_id: 'HK-1', distance_km: 1.2, base_eta_minutes: 5, is_adjacent: true },
  { id: 5, source_zone_id: 'HBT-1', target_zone_id: 'HBT-2', distance_km: 1.5, base_eta_minutes: 6, is_adjacent: true },
  { id: 6, source_zone_id: 'CG-1', source_name: 'Cầu Giấy 1', target_zone_id: 'CG-2', distance_km: 1.8, base_eta_minutes: 7, is_adjacent: true },
  { id: 7, source_zone_id: 'DD-1', target_zone_id: 'HBT-2', distance_km: 2.8, base_eta_minutes: 10, is_adjacent: true }
];

const MOCK_METRICS = {
  center_name: 'Trung tâm điều phối Hà Nội',
  is_online: true,
  total_h3_zones: 30,
  sync_interval_seconds: 120,
  total_deficit_cars: 66,
  red_zones_count: 1,
  confidence_score: 90.0,
  forecast_mode: 'live',
  weather_condition: 'Mưa - Giờ cao điểm'
};

const MOCK_PROPOSAL = {
  id: 'PROP-20260805-01',
  hotspot_code: 'HOT-04-202608051319',
  agent_version: 'gsm14-agent/1.4.0',
  target_zone_id: 'HK-1',
  target_zone_name: 'Hoàn Kiếm 1',
  confidence_rate: 92.0,
  valid_until: '20:27 05-08',
  
  fulfilment_rate_no_action: 88.4,
  fulfilment_rate_proposed: 92.0,
  
  remaining_deficit_no_action: 66,
  remaining_deficit_proposed: 58,
  
  avg_eta_no_action: 7.8,
  avg_eta_proposed: 6.4,
  
  completed_trips_no_action: 42,
  completed_trips_proposed: 52,
  
  deadhead_cost: 198400,
  bonus_cost: 600000,
  bonus_budget_cap: 900000,
  added_revenue: 0,
  net_bonus_revenue: 600000,
  
  status: 'pending'
};

const MOCK_REBALANCE_COMMANDS = [
  {
    id: 1,
    source_zone_id: 'CG-1',
    source_name: 'Cầu Giấy 1 · khả dụng 16 xe',
    cars_count: 4,
    target_zone_id: 'HK-1',
    target_name: 'Hoàn Kiếm 1',
    eta_minutes: 22
  },
  {
    id: 2,
    source_zone_id: 'TH-1',
    source_name: 'Tây Hồ 1 · khả dụng 15 xe',
    cars_count: 4,
    target_zone_id: 'HK-1',
    target_name: 'Hoàn Kiếm 1',
    eta_minutes: 18
  }
];

const MOCK_POLICY_CHECKS = [
  {
    id: 1,
    name: 'An toàn cung vùng nguồn',
    badge: 'Chặn duyệt',
    description: 'Mọi vùng nguồn còn tối thiểu 8 xe sẵn sàng sau điều chuyển.',
    status: 'pass'
  },
  {
    id: 2,
    name: 'Khoảng cách và ETA',
    badge: 'Chặn duyệt',
    description: 'Giới hạn 8 km và 25 phút cho mỗi lệnh.',
    status: 'pass'
  },
  {
    id: 3,
    name: 'Ngân sách thưởng',
    badge: 'Chặn duyệt',
    description: '600.000đ / 900.000đ.',
    status: 'pass'
  },
  {
    id: 4,
    name: 'Hệ số giá khách hàng',
    badge: 'Chặn duyệt',
    description: 'Mức 1.0x, trần chính sách 1.2x.',
    status: 'pass'
  },
  {
    id: 5,
    name: 'Độ mới snapshot',
    badge: 'Chặn duyệt',
    description: 'Snapshot có hiệu lực trong 8 phút kể từ lúc sinh đề xuất.',
    status: 'pass'
  }
];

// Service functions
export const fetchH3Zones = async () => {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from('h3_zones').select('*');
      if (!error && data && data.length > 0) return data;
    } catch (err) {
      console.warn('Supabase fetch failed, fallback to mock data:', err);
    }
  }
  return MOCK_ZONES;
};

export const fetchGraphEdges = async () => {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from('h3_graph_edges').select('*');
      if (!error && data && data.length > 0) return data;
    } catch (err) {
      console.warn('Supabase fetch failed, fallback to mock data:', err);
    }
  }
  return MOCK_GRAPH_EDGES;
};

export const fetchMetrics = async () => {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from('metrics_summary').select('*').single();
      if (!error && data) return data;
    } catch (err) {
      console.warn('Supabase fetch failed, fallback to mock data:', err);
    }
  }
  return MOCK_METRICS;
};

export const fetchLatestProposal = async () => {
  if (isSupabaseConfigured) {
    try {
      const { data: prop, error: propErr } = await supabase.from('proposals').select('*').limit(1).single();
      const { data: cmds } = await supabase.from('rebalance_commands').select('*');
      const { data: checks } = await supabase.from('policy_checks').select('*');
      if (!propErr && prop) {
        return {
          proposal: prop,
          commands: cmds && cmds.length > 0 ? cmds : MOCK_REBALANCE_COMMANDS,
          policyChecks: checks && checks.length > 0 ? checks : MOCK_POLICY_CHECKS
        };
      }
    } catch (err) {
      console.warn('Supabase fetch failed, fallback to mock data:', err);
    }
  }
  return {
    proposal: MOCK_PROPOSAL,
    commands: MOCK_REBALANCE_COMMANDS,
    policyChecks: MOCK_POLICY_CHECKS
  };
};

export const updateProposalStatus = async (proposalId, status) => {
  if (isSupabaseConfigured) {
    try {
      await supabase.from('proposals').update({ status }).eq('id', proposalId);
    } catch (err) {
      console.warn('Failed to update proposal on Supabase:', err);
    }
  }
  return { success: true, proposalId, status };
};

// Sync all Web Data (H3 Zones, custom names, visibility, supply/demand) to Supabase
export const saveZonesToSupabase = async (zonesList) => {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Chưa cấu hình Supabase URL & Key trong .env' };
  }

  try {
    const payload = zonesList.map(z => ({
      id: z.id || z.h3_index,
      h3_index: z.h3_index,
      name: z.name || `Zone`,
      district: z.district || 'Hà Nội',
      lat: z.lat,
      lng: z.lng,
      supply: z.supply || 0,
      demand: z.demand || 0,
      status: z.status || 'adequate',
      is_visible: z.isVisible !== false,
      updated_at: new Date().toISOString()
    }));

    const { data, error } = await supabase.from('h3_zones').upsert(payload, { onConflict: 'id' });

    if (error) {
      console.error('Supabase upsert zones error:', error);
      return { success: false, error: error.message };
    }

    return { success: true, count: payload.length };
  } catch (err) {
    console.error('Failed to sync data to Supabase:', err);
    return { success: false, error: err.message };
  }
};
