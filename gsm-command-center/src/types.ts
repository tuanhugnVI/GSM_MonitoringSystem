export type NavView = 'dashboard' | 'proposals' | 'analytics' | 'history' | 'zones';
export type Language = 'vi' | 'en';
export type ZoneStatus = 'surplus' | 'balanced' | 'deficit' | 'watch';
export type ForecastTime = 'live' | '+15m' | '+30m' | '+60m';

export interface Zone {
  id: string;
  name: string;
  nameEn: string;
  status: ZoneStatus;
  points: string; // SVG hex points
  center: { x: number; y: number };
  surplusCount: number; // positive for surplus, negative for deficit
  activeFleet: number;
  targetFleet: number;
  demandIndex: number; // 0 - 100
  models: {
    VF8: number;
    VF5: number;
    VFe34: number;
    VF9: number;
  };
  weather: {
    temp: number;
    condition: string;
  };
  description: string;
}

export interface RebalanceCommand {
  id: string;
  sourceZoneId: string;
  targetZoneId: string;
  sourceName: string;
  targetName: string;
  sourceRemainingFleet: string;
  fleetAllocation: {
    VF8?: number;
    VF5?: number;
    VFe34?: number;
    VF9?: number;
  };
  subsidy?: string;
  eta: string;
  status: 'active' | 'scheduled' | 'completed' | 'paused';
  createdTime: string;
}

export interface Proposal {
  id: string;
  title: string;
  titleEn: string;
  category: 'demand_spike' | 'battery_rebalance' | 'shift_change' | 'event_dispatch';
  impactScore: number;
  ffrGain: string;
  etaReduction: string;
  vehicleCount: number;
  sourceZone: string;
  targetZone: string;
  reasoning: string[];
  reasoningEn: string[];
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface OperationalAlert {
  id: string;
  type: 'critical' | 'warning' | 'info';
  title: string;
  titleEn: string;
  message: string;
  messageEn: string;
  timestamp: string;
  read: boolean;
}

export interface AnalyticsSummary {
  totalFleet: number;
  activeDispatches: number;
  currentFFR: number; // Fulfillment rate %
  avgETA: number; // in minutes
  surplusZonesCount: number;
  deficitZonesCount: number;
  co2SavedTons: number;
}
