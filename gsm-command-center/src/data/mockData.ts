import { Zone, RebalanceCommand, Proposal, OperationalAlert, AnalyticsSummary } from '../types';

export const initialZones: Zone[] = [
  {
    id: 'tay-ho',
    name: 'Tây Hồ',
    nameEn: 'Tay Ho',
    status: 'surplus',
    points: '400,200 450,171 500,200 500,257 450,286 400,257',
    center: { x: 450, y: 228 },
    surplusCount: 12,
    activeFleet: 48,
    targetFleet: 36,
    demandIndex: 32,
    models: { VF8: 18, VF5: 15, VFe34: 10, VF9: 5 },
    weather: { temp: 31, condition: 'Nắng nhẹ' },
    description: 'Đội xe nhàn rỗi hơn 15 phút tập trung gần Công viên Nước Hồ Tây.'
  },
  {
    id: 'tay-ho-north',
    name: 'Tây Hồ Bắc',
    nameEn: 'Tay Ho North',
    status: 'surplus',
    points: '450,114 500,85 550,114 550,171 500,200 450,171',
    center: { x: 500, y: 142 },
    surplusCount: 8,
    activeFleet: 30,
    targetFleet: 22,
    demandIndex: 28,
    models: { VF8: 10, VF5: 12, VFe34: 6, VF9: 2 },
    weather: { temp: 31, condition: 'Nắng nhẹ' },
    description: 'Khu vực Phú Xá - Ciputra có lượng xe dự phòng dồi dào.'
  },
  {
    id: 'ba-dinh',
    name: 'Ba Đình',
    nameEn: 'Ba Dinh',
    status: 'deficit',
    points: '500,314 550,285 600,314 600,371 550,400 500,371',
    center: { x: 550, y: 342 },
    surplusCount: -8,
    activeFleet: 24,
    targetFleet: 32,
    demandIndex: 89,
    models: { VF8: 8, VF5: 8, VFe34: 6, VF9: 2 },
    weather: { temp: 32, condition: 'Nắng nóng' },
    description: 'Nhu cầu tăng đột biến do sự kiện lớn vừa kết thúc tại Trung tâm Hội nghị.'
  },
  {
    id: 'cau-giay',
    name: 'Cầu Giấy',
    nameEn: 'Cau Giay',
    status: 'watch',
    points: '300,314 350,285 400,314 400,371 350,400 300,371',
    center: { x: 350, y: 342 },
    surplusCount: 2,
    activeFleet: 42,
    targetFleet: 40,
    demandIndex: 68,
    models: { VF8: 14, VF5: 18, VFe34: 8, VF9: 2 },
    weather: { temp: 32, condition: 'Nắng' },
    description: 'Nhu cầu cao vào giờ cao điểm văn phòng Duy Tân & Keangnam.'
  },
  {
    id: 'dong-da',
    name: 'Đống Đa',
    nameEn: 'Dong Da',
    status: 'balanced',
    points: '400,428 450,399 500,428 500,485 450,514 400,485',
    center: { x: 450, y: 456 },
    surplusCount: 0,
    activeFleet: 38,
    targetFleet: 38,
    demandIndex: 55,
    models: { VF8: 12, VF5: 14, VFe34: 10, VF9: 2 },
    weather: { temp: 31, condition: 'Mây rải rác' },
    description: 'Khu vực ổn định, tỷ lệ đáp ứng chuyến đạt 98.2%.'
  },
  {
    id: 'hoan-kiem',
    name: 'Hoàn Kiếm',
    nameEn: 'Hoan Kiem',
    status: 'balanced',
    points: '600,200 650,171 700,200 700,257 650,286 600,257',
    center: { x: 650, y: 228 },
    surplusCount: 1,
    activeFleet: 50,
    targetFleet: 49,
    demandIndex: 72,
    models: { VF8: 20, VF5: 15, VFe34: 10, VF9: 5 },
    weather: { temp: 31, condition: 'Nắng nhẹ' },
    description: 'Khu trung tâm Phố Cổ có lưu lượng khách du lịch đều đặn.'
  },
  {
    id: 'nam-tu-liem',
    name: 'Nam Từ Liêm',
    nameEn: 'Nam Tu Liem',
    status: 'watch',
    points: '200,428 250,399 300,428 300,485 250,514 200,485',
    center: { x: 250, y: 456 },
    surplusCount: -3,
    activeFleet: 29,
    targetFleet: 32,
    demandIndex: 78,
    models: { VF8: 10, VF5: 11, VFe34: 6, VF9: 2 },
    weather: { temp: 32, condition: 'Nắng' },
    description: 'Chuẩn bị gia tăng nhu cầu sau giờ làm tại KĐT Mỹ Đình.'
  },
  {
    id: 'hai-ba-trung',
    name: 'Hai Bà Trưng',
    nameEn: 'Hai Ba Trung',
    status: 'balanced',
    points: '600,428 650,399 700,428 700,485 650,514 600,485',
    center: { x: 650, y: 456 },
    surplusCount: 1,
    activeFleet: 36,
    targetFleet: 35,
    demandIndex: 52,
    models: { VF8: 10, VF5: 16, VFe34: 8, VF9: 2 },
    weather: { temp: 31, condition: 'Nắng' },
    description: 'Lưu thông mượt mà khu vực Bách Khoa - Times City.'
  }
];

export const initialCommands: RebalanceCommand[] = [
  {
    id: 'CMD-8924',
    sourceZoneId: 'tay-ho',
    targetZoneId: 'ba-dinh',
    sourceName: 'Tây Hồ',
    targetName: 'Ba Đình',
    sourceRemainingFleet: '7/15 xe còn lại',
    fleetAllocation: { VF8: 10, VF5: 5 },
    subsidy: 'Trợ giá 40%',
    eta: '8p',
    status: 'active',
    createdTime: '10 phút trước'
  },
  {
    id: 'CMD-8923',
    sourceZoneId: 'cau-giay',
    targetZoneId: 'nam-tu-liem',
    sourceName: 'Cầu Giấy',
    targetName: 'Nam Từ Liêm',
    sourceRemainingFleet: '12/20 xe còn lại',
    fleetAllocation: { VF5: 8 },
    eta: '12p',
    status: 'active',
    createdTime: '18 phút trước'
  },
  {
    id: 'CMD-8922',
    sourceZoneId: 'tay-ho-north',
    targetZoneId: 'ba-dinh',
    sourceName: 'Tây Hồ Bắc',
    targetName: 'Ba Đình',
    sourceRemainingFleet: 'Đã hoàn thành',
    fleetAllocation: { VF8: 6, VFe34: 4 },
    subsidy: 'Trợ giá 30%',
    eta: '15p',
    status: 'completed',
    createdTime: '45 phút trước'
  }
];

export const initialProposals: Proposal[] = [
  {
    id: 'PROP-102',
    title: 'Điều chuyển cân bằng Tây Hồ -> Ba Đình',
    titleEn: 'Rebalance Tay Ho -> Ba Dinh',
    category: 'demand_spike',
    impactScore: 96,
    ffrGain: '+3.6%',
    etaReduction: '5.2p -> 3.8p',
    vehicleCount: 15,
    sourceZone: 'Tây Hồ',
    targetZone: 'Ba Đình',
    reasoning: [
      'Phát hiện nhu cầu tăng cao tại Ba Đình do kết thúc sự kiện.',
      'Đội xe nhàn rỗi > 15p tại Tây Hồ tối ưu để điều phối ngay.'
    ],
    reasoningEn: [
      'High demand spike detected in Ba Dinh due to event wrap-up.',
      'Idle fleet > 15m in Tay Ho optimal for immediate dispatch.'
    ],
    status: 'pending',
    createdAt: '10:14:00'
  },
  {
    id: 'PROP-103',
    title: 'Ứng cứu giờ cao điểm Duy Tân (Cầu Giấy -> Nam Từ Liêm)',
    titleEn: 'Rush Hour Support Duy Tan (Cau Giay -> Nam Tu Liem)',
    category: 'shift_change',
    impactScore: 88,
    ffrGain: '+2.1%',
    etaReduction: '6.0p -> 4.2p',
    vehicleCount: 8,
    sourceZone: 'Cầu Giấy',
    targetZone: 'Nam Từ Liêm',
    reasoning: [
      'Nhu cầu tan sở tại Keangnam / Duy Tân tăng 42% trong 20 phút tới.',
      'Chuyển bớt 8 xe VF5 từ Cầu Giấy để đón đầu luồng khách.'
    ],
    reasoningEn: [
      'Rush hour demand around Keangnam / Duy Tan expected +42% in 20m.',
      'Transfer 8 VF5 cars from Cau Giay to meet incoming demand.'
    ],
    status: 'approved',
    createdAt: '10:02:15'
  },
  {
    id: 'PROP-104',
    title: 'Sạc bổ sung & Cân đối xe khu vực Phố Cổ',
    titleEn: 'Battery Recharging & Old Quarter Fleet Balancing',
    category: 'battery_rebalance',
    impactScore: 79,
    ffrGain: '+1.4%',
    etaReduction: '4.5p -> 4.0p',
    vehicleCount: 6,
    sourceZone: 'Hoàn Kiếm',
    targetZone: 'Đống Đa',
    reasoning: [
      '6 xe VinFast VF8 tại Hoàn Kiếm có mức pin < 25%.',
      'Điều hướng về trạm sạc siêu nhanh Đống Đa duy trì khả năng phục vụ.'
    ],
    reasoningEn: [
      '6 VF8 cars in Hoan Kiem have battery level < 25%.',
      'Reroute to Dong Da ultra-fast charging hub to maintain readiness.'
    ],
    status: 'pending',
    createdAt: '09:45:00'
  }
];

export const initialAlerts: OperationalAlert[] = [
  {
    id: 'ALT-01',
    type: 'critical',
    title: 'Thiếu hụt xe nghiêm trọng tại Ba Đình',
    titleEn: 'Severe Fleet Deficit at Ba Dinh',
    message: 'Nhu cầu vượt 35% so với dự báo do sự kiện bất ngờ tại Cung Thể thao Quần Ngựa.',
    messageEn: 'Demand exceeds forecast by 35% due to unexpected event wrap-up.',
    timestamp: '10:12:00',
    read: false
  },
  {
    id: 'ALT-02',
    type: 'warning',
    title: 'Trụ sạc Đống Đa quá tải 85%',
    titleEn: 'Dong Da Charging Station 85% Occupied',
    message: 'Khuyến nghị điều hướng xe sạc sang trạm Vincom Nguyễn Chí Thanh.',
    messageEn: 'Recommend rerouting charging EVs to Vincom Nguyen Chi Thanh.',
    timestamp: '09:58:20',
    read: false
  },
  {
    id: 'ALT-03',
    type: 'info',
    title: 'Thời tiết: Nắng nóng 32°C',
    titleEn: 'Weather: Hot 32°C',
    message: 'Nhu cầu đi xe điều hòa tăng cao thêm 18% trên toàn Hà Nội.',
    messageEn: 'Demand for air-conditioned rides increased by 18% across Hanoi.',
    timestamp: '09:30:00',
    read: true
  }
];

export const initialAnalytics: AnalyticsSummary = {
  totalFleet: 320,
  activeDispatches: 2,
  currentFFR: 96.4,
  avgETA: 4.2,
  surplusZonesCount: 2,
  deficitZonesCount: 1,
  co2SavedTons: 14.8
};
