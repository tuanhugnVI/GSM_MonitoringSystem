export const initialZones = [
  {
    id: 'tay-ho',
    name: 'Tây Hồ',
    nameEn: 'Tay Ho',
    status: 'surplus',
    lat: 21.0592,
    lng: 105.8288,
    surplusCount: 12,
    activeFleet: 48,
    targetFleet: 36,
    demandIndex: 32,
    subsidyCoefficient: 1.0,
    budget: 50000000,
    weather: { temp: 31, condition: 'Nắng nhẹ' },
    description: 'Đội xe nhàn rỗi hơn 15 phút tập trung gần Công viên Nước Hồ Tây.'
  },
  {
    id: 'ba-dinh',
    name: 'Ba Đình',
    nameEn: 'Ba Dinh',
    status: 'deficit',
    lat: 21.0345,
    lng: 105.8267,
    surplusCount: -8,
    activeFleet: 24,
    targetFleet: 32,
    demandIndex: 89,
    subsidyCoefficient: 1.5,
    budget: 150000000,
    weather: { temp: 32, condition: 'Nắng nóng' },
    description: 'Nhu cầu tăng đột biến do sự kiện lớn vừa kết thúc tại Trung tâm Hội nghị.'
  },
  {
    id: 'cau-giay',
    name: 'Cầu Giấy',
    nameEn: 'Cau Giay',
    status: 'watch',
    lat: 21.0298,
    lng: 105.7952,
    surplusCount: 2,
    activeFleet: 42,
    targetFleet: 40,
    demandIndex: 68,
    subsidyCoefficient: 1.2,
    budget: 80000000,
    weather: { temp: 32, condition: 'Nắng' },
    description: 'Nhu cầu cao vào giờ cao điểm văn phòng Duy Tân & Keangnam.'
  },
  {
    id: 'dong-da',
    name: 'Đống Đa',
    nameEn: 'Dong Da',
    status: 'balanced',
    lat: 21.0152,
    lng: 105.8236,
    surplusCount: 0,
    activeFleet: 38,
    targetFleet: 38,
    demandIndex: 55,
    subsidyCoefficient: 1.0,
    budget: 45000000,
    weather: { temp: 31, condition: 'Mây rải rác' },
    description: 'Khu vực ổn định, tỷ lệ đáp ứng chuyến đạt 98.2%.'
  },
  {
    id: 'hoan-kiem',
    name: 'Hoàn Kiếm',
    nameEn: 'Hoan Kiem',
    status: 'balanced',
    lat: 21.0285,
    lng: 105.8542,
    surplusCount: 1,
    activeFleet: 50,
    targetFleet: 49,
    demandIndex: 72,
    subsidyCoefficient: 1.1,
    budget: 60000000,
    weather: { temp: 31, condition: 'Nắng nhẹ' },
    description: 'Khu trung tâm Phố Cổ có lưu lượng khách du lịch đều đặn.'
  },
  {
    id: 'nam-tu-liem',
    name: 'Nam Từ Liêm',
    nameEn: 'Nam Tu Liem',
    status: 'watch',
    lat: 21.0135,
    lng: 105.7599,
    surplusCount: -3,
    activeFleet: 29,
    targetFleet: 32,
    demandIndex: 78,
    subsidyCoefficient: 1.3,
    budget: 90000000,
    weather: { temp: 32, condition: 'Nắng' },
    description: 'Chuẩn bị gia tăng nhu cầu sau giờ làm tại KĐT Mỹ Đình.'
  },
  {
    id: 'hai-ba-trung',
    name: 'Hai Bà Trưng',
    nameEn: 'Hai Ba Trung',
    status: 'balanced',
    lat: 21.0062,
    lng: 105.8492,
    surplusCount: 1,
    activeFleet: 36,
    targetFleet: 35,
    demandIndex: 52,
    subsidyCoefficient: 1.0,
    budget: 40000000,
    weather: { temp: 31, condition: 'Nắng' },
    description: 'Lưu thông mượt mà khu vực Bách Khoa - Times City.'
  }
];

export const initialCommands = [
  {
    id: 'CMD-8924',
    sourceZoneId: 'tay-ho',
    targetZoneId: 'ba-dinh',
    sourceName: 'Tây Hồ',
    targetName: 'Ba Đình',
    sourceRemainingFleet: '7/15 xe còn lại',
    vehicleCount: 15,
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
    vehicleCount: 8,
    eta: '12p',
    status: 'active',
    createdTime: '18 phút trước'
  }
];

export const initialProposals = [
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
      'Chuyển bớt 8 xe từ Cầu Giấy để đón đầu luồng khách.'
    ],
    reasoningEn: [
      'Rush hour demand around Keangnam / Duy Tan expected +42% in 20m.',
      'Transfer 8 cars from Cau Giay to meet incoming demand.'
    ],
    status: 'approved',
    createdAt: '10:02:15'
  }
];

export const initialAlerts = [
  {
    id: 'ALT-01',
    type: 'critical',
    title: 'Thiếu hụt xe nghiêm trọng tại Ba Đình',
    titleEn: 'Severe Fleet Deficit at Ba Dinh',
    message: 'Nhu cầu vượt 35% so với dự báo do sự kiện bất ngờ tại Cung Thể thao Quần Ngựa.',
    messageEn: 'Demand exceeds forecast by 35% due to unexpected event wrap-up.',
    timestamp: '10:12:00',
    read: false
  }
];

export const initialAnalytics = {
  totalFleet: 320,
  activeDispatches: 2,
  currentFFR: 96.4,
  avgETA: 4.2,
  surplusZonesCount: 2,
  deficitZonesCount: 1,
  co2SavedTons: 14.8
};
