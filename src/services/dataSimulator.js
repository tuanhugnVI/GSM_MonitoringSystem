import { latLngToCell, cellToChildren, cellToBoundary, gridDisk, cellToLatLng } from 'h3-js';
import { supabase } from './supabaseClient';
import { zoneNames } from '../data/zoneNames';

class DataSimulator {
  constructor() {
    // Generate H3 Res 7 for Inner Hanoi (k=6 radius ~ 127 cells)
    const centerHex = latLngToCell(21.0285, 105.8542, 7);
    const hexes = gridDisk(centerHex, 6);
    
    // Total online active fleet is ~7800 cars, distributed across ~127 zones (average ~60 cars/zone)
    this.zones = hexes.map((hex, i) => {
      const latLng = cellToLatLng(hex);
      const mappedName = zoneNames[hex] || `Khu vực ${hex.substring(hex.length - 5).toUpperCase()}`;
        const isOuterOrRiver = /^Hà Nội|Gia Lâm|Đông Anh|Thanh Trì|Hoài Đức|Đan Phượng|Thanh Oai|Thường Tín|Mê Linh|Sóc Sơn|Chương Mỹ|Ngọc Thụy|Cự Khối|Yên Phụ|Tứ Liên|Nhật Tân|Phú Thượng|Tàm Xá|Vĩnh Ngọc|Hải Bối/i.test(mappedName);
        const hasLargeUrban = /Đa Tốn|Kiêu Kỵ|Dương Xá|Trâu Quỳ|Đặng Xá|Đông Hội|Mai Lâm|Xuân Canh|An Khánh|Vân Canh|Kim Chung|Di Trạch|Tân Triều|Thanh Liệt|Tứ Hiệp|Bồ Đề|Thạch Bàn|Long Biên/i.test(mappedName);
        
        return {
          id: hex,
          name: mappedName,
          nameEn: mappedName,
          status: 'balanced',
          lat: latLng[0],
          lng: latLng[1],
          activeFleet: Math.floor(Math.random() * 40) + 40, // 40-80 cars per zone initially
          targetFleet: 60,
          demandIndex: Math.floor(Math.random() * 40) + 30,
          subsidyCoefficient: 1.0,
          budget: 50000000,
          weather: { temp: 31, condition: 'Nắng nhẹ' },
          description: 'Khu vực tự động (Auto-generated)',
          is_active: !(isOuterOrRiver && !hasLargeUrban)
        };
    });

    this.listeners = [];
    this.timer = null;
    this.res9CellsCache = [];

    // Simulated Clock State (Minutes from 00:00)
    this.simulatedMinutes = 420; // Starts at 07:00 AM
    this.speedMultiplier = 10;   // Default 10x speed (1s real = 10s sim)
    this.isPaused = false;

    // Database batching variables
    this.metricsBuffer = [];
    this.minutesSinceLastInsert = 0;

    // Sync zones to Supabase database (Upsert)
    this.syncZonesToDatabase();
  }

  async syncZonesToDatabase() {
    // 1. Fetch existing zones from Supabase
    const { data: existingZones, error: fetchError } = await supabase.from('zones').select('id, name, is_active');
    
    if (fetchError) {
      console.error('[Supabase] Failed to fetch existing zones:', fetchError);
      // Fallback to simple upsert if fetch fails
    }
    
    // Create a map for quick lookup
    const existingZoneMap = {};
    if (existingZones) {
      existingZones.forEach(z => {
        existingZoneMap[z.id] = z;
      });
    }

    // 2. Merge state (Respect DB state for existing zones)
    let needsReactUpdate = false;
    
    this.zones = this.zones.map(z => {
      if (existingZoneMap[z.id]) {
        const dbZone = existingZoneMap[z.id];
        if (dbZone.is_active !== z.is_active || dbZone.name !== z.name) {
          needsReactUpdate = true;
          return { ...z, is_active: dbZone.is_active, name: dbZone.name, nameEn: dbZone.name };
        }
      }
      return z;
    });

    if (needsReactUpdate) {
      this.broadcast(); // Trigger UI update with fetched states
    }

    // 3. Upsert all zones (will safely overwrite existing with their own respected state)
    const zonesToUpsert = this.zones.map(z => ({
      id: z.id,
      name: z.name,
      lat: z.lat,
      lng: z.lng,
      is_active: z.is_active
    }));
    
    const { error } = await supabase.from('zones').upsert(zonesToUpsert);
    if (error) {
      console.error('[Supabase] Failed to sync zones to database:', error);
    } else {
      console.log(`[Supabase] Synced ${zonesToUpsert.length} zones to database.`);
    }
  }

  async toggleZoneVisibility(zoneId) {
    const zoneIndex = this.zones.findIndex(z => z.id === zoneId);
    if (zoneIndex === -1) return;
    
    const newStatus = !this.zones[zoneIndex].is_active;
    
    // Create new array reference to trigger React re-render
    const newZones = [...this.zones];
    newZones[zoneIndex] = { ...newZones[zoneIndex], is_active: newStatus };
    this.zones = newZones;
    
    // Fire-and-forget update to DB
    supabase.from('zones').update({ is_active: newStatus }).eq('id', zoneId).then(({ error }) => {
      if (error) console.error(`[Supabase] Failed to update zone ${zoneId} visibility:`, error);
    });
    
    this.broadcast(); // Force UI update via broadcast
  }

  async renameZone(zoneId, newName) {
    const zoneIndex = this.zones.findIndex(z => z.id === zoneId);
    if (zoneIndex === -1) return;
    
    // Create new array reference to trigger React re-render
    const newZones = [...this.zones];
    newZones[zoneIndex] = { ...newZones[zoneIndex], name: newName, nameEn: newName };
    this.zones = newZones;
    
    // Fire-and-forget update to DB
    supabase.from('zones').update({ name: newName }).eq('id', zoneId).then(({ error }) => {
      if (error) console.error(`[Supabase] Failed to rename zone ${zoneId}:`, error);
    });
    
    this.broadcast(); // Force UI update
  }

  getRandomNoise(min = -5, max = 5) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  // Calculate Diurnal Time-of-Day Traffic Multiplier (Bimodal Gaussian for Rush Hours)
  getTimeOfDayFactor(minutes) {
    const hours = (minutes / 60) % 24;
    const morningPeak = Math.exp(-Math.pow(hours - 8, 2) / (2 * Math.pow(1.5, 2))) * 1.6;
    const eveningPeak = Math.exp(-Math.pow(hours - 17.5, 2) / (2 * Math.pow(2.0, 2))) * 1.8;
    const baseTraffic = 0.3;
    return baseTraffic + morningPeak + eveningPeak;
  }

  formatSimulatedTime() {
    const totalMins = Math.floor(this.simulatedMinutes) % (24 * 60);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    const hrsStr = hrs.toString().padStart(2, '0');
    const minsStr = mins.toString().padStart(2, '0');
    return `${hrsStr}:${minsStr}`;
  }

  generateRes9Cells() {
    const res9List = [];
    this.zones.forEach((zone) => {
      if (!zone.is_active) return;
      try {
        const parentRes7Cell = zone.id;
        const childrenRes9 = cellToChildren(parentRes7Cell, 9);

        childrenRes9.forEach((childCell, idx) => {
          const baseDemand = zone.demandIndex || 50;
          const microNoise = Math.sin(idx + this.simulatedMinutes / 10) * 12 + this.getRandomNoise(-6, 6);
          const microDemand = Math.max(0, Math.min(100, Math.round(baseDemand + microNoise)));
          
          const baseFleet = zone.activeFleet || 15;
          const microFleetNoise = Math.cos(idx + this.simulatedMinutes / 8) * 3 + this.getRandomNoise(-1, 1);
          const microFleet = Math.max(0, Math.round(baseFleet / 49 + microFleetNoise)); // Distributed density

          res9List.push({
            h3Index: childCell,
            parentZoneId: zone.id,
            demandIndex: microDemand,
            activeFleet: microFleet,
            parentActiveFleet: zone.activeFleet,
            boundary: cellToBoundary(childCell)
          });
        });
      } catch (err) {
        // Silent catch for performance
      }
    });
    this.res9CellsCache = res9List;
    return res9List;
  }

  tick() {
    if (this.isPaused) return;

    // Advance simulated clock
    const minutesAdded = (2 * this.speedMultiplier) / 60;
    this.simulatedMinutes = (this.simulatedMinutes + minutesAdded) % (24 * 60);

    const timeFactor = this.getTimeOfDayFactor(this.simulatedMinutes);

    // Dynamic Vehicle Flow & Demand Simulation
    this.zones = this.zones.map((zone) => {
      if (!zone.is_active) return zone; // Skip processing for inactive zones

      // 1. Demand Index fluctuates with diurnal curve + Poisson noise
      const targetBaseDemand = 42 * timeFactor;
      const demandNoise = this.getRandomNoise(-7, 7);
      let newDemand = Math.max(10, Math.min(100, Math.round(targetBaseDemand + demandNoise)));

      // 2. Active Fleet Dynamics (Random Walk for idle cars)
      let activeFleet = zone.activeFleet || 50;

      // Cars drift between zones organically (Random Walk effect)
      // Some cars leave the zone, some enter from neighbors. We simulate this macroscopically.
      const driftNoise = this.getRandomNoise(-4, 4); 
      
      // Drivers also reposition towards high subsidy zones organically
      const driverFlowIn = Math.max(0, Math.floor((zone.subsidyCoefficient || 1.0) * 2) - 2);

      // High demand slightly "locks" active cars into trips, reducing visible idle cars temporarily
      const tripsTaken = Math.min(activeFleet * 0.2, (newDemand / 100) * 8);

      activeFleet = Math.max(5, Math.round(activeFleet + driftNoise + driverFlowIn - tripsTaken));

      // 3. Compute Supply-Demand Gap & Status
      const expectedFleetNeeded = newDemand / 2.0; 
      const supplyRatio = expectedFleetNeeded > 0 ? (activeFleet / expectedFleetNeeded) : 1;

      let newStatus = 'balanced';
      if (supplyRatio < 0.65 || newDemand >= 75) {
        newStatus = 'deficit';
      } else if (supplyRatio > 1.35 && newDemand <= 35) {
        newStatus = 'surplus';
      } else if (supplyRatio < 0.95 || newDemand >= 55) {
        newStatus = 'watch';
      }

      return {
        ...zone,
        demandIndex: newDemand,
        activeFleet: activeFleet,
        status: newStatus
      };
    });

    // Buffer the current tick state for all zones
    const currentTimeStr = this.formatSimulatedTime();
    const currentVirtualMins = Math.floor(this.simulatedMinutes);
    
    this.zones.forEach(z => {
      if (!z.is_active) return; // Skip pushing metrics for hidden zones
      
      this.metricsBuffer.push({
        zone_id: z.id,
        virtual_time_str: currentTimeStr,
        virtual_minutes: currentVirtualMins,
        demand_index: z.demandIndex,
        active_fleet: z.activeFleet,
        supply_ratio: (z.demandIndex / 2.0) > 0 ? z.activeFleet / (z.demandIndex / 2.0) : 1
      });
    });

    this.minutesSinceLastInsert += minutesAdded;

    // Trigger batch insert every 10 virtual minutes
    if (this.minutesSinceLastInsert >= 10) {
      this.minutesSinceLastInsert -= 10;
      
      if (this.metricsBuffer.length > 0) {
        const dataToInsert = [...this.metricsBuffer];
        this.metricsBuffer = []; // Clear buffer immediately to prevent duplicates
        
        // Fire-and-forget Supabase Insert
        supabase.from('zone_metrics_history').insert(dataToInsert).then(({ error }) => {
          if (error) {
            console.error('[Supabase] Batch insert failed:', error);
          } else {
            console.log(`[Supabase] Batch inserted ${dataToInsert.length} records at virtual time ${currentTimeStr}`);
          }
        });
      }
    }

    const res9Cells = this.generateRes9Cells();
    this.broadcast();
  }

  broadcast() {
    const payload = {
      zones: this.zones,
      res9Cells: this.res9CellsCache.length > 0 ? this.res9CellsCache : this.generateRes9Cells(),
      simulatedTimeStr: this.formatSimulatedTime(),
      simulatedMinutes: this.simulatedMinutes,
      speedMultiplier: this.speedMultiplier,
      isPaused: this.isPaused,
      timestamp: Date.now()
    };

    this.listeners.forEach((cb) => cb(payload));
  }

  setSpeedMultiplier(multiplier) {
    this.speedMultiplier = multiplier;
    this.tick();
  }

  togglePause() {
    this.isPaused = !this.isPaused;
    this.broadcast();
  }

  start(intervalMs = 2000) {
    if (this.timer) return;
    this.tick();
    this.timer = setInterval(() => this.tick(), intervalMs);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  subscribe(callback) {
    this.listeners.push(callback);
    callback({
      zones: this.zones,
      res9Cells: this.res9CellsCache.length > 0 ? this.res9CellsCache : this.generateRes9Cells(),
      simulatedTimeStr: this.formatSimulatedTime(),
      simulatedMinutes: this.simulatedMinutes,
      speedMultiplier: this.speedMultiplier,
      isPaused: this.isPaused,
      timestamp: Date.now()
    });

    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  updateZoneTarget(zoneId, targetFleet) {
    this.zones = this.zones.map(z => z.id === zoneId ? { ...z, targetFleet } : z);
    this.tick();
  }

  addZone(newZone) {
    this.zones.push(newZone);
    this.tick();
  }
}

export const dataSimulator = new DataSimulator();
