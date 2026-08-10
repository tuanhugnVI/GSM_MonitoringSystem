import { latLngToCell, cellToChildren, cellToBoundary, gridDisk, cellToLatLng } from 'h3-js';
import { supabase } from './supabaseClient';
import { zoneNames } from '../data/zoneNames';

class DataSimulator {
  constructor() {
    this.listeners = [];
    this.timer = null;
    this.res9CellsCache = [];
    this.metricsBuffer = [];
    this.minutesSinceLastInsert = 0;

    // Simulated Clock State (Minutes from 00:00)
    this.simulatedMinutes = 420; // Starts at 07:00 AM
    this.speedMultiplier = 10;   // Default 10x speed (1s real = 10s sim)
    this.isPaused = false;
    
    this.zones = [];
    this.playbackData = null;
    this.anomaliesData = [];
    this.activeAnomalies = [];
    this.lastPausedHour = -1; // Track which hour we paused for anomalies
    
    this.loadScenario('playback_data.json');
  }

  async loadScenario(scenarioFileName) {
    try {
      const res = await fetch(`/data/${scenarioFileName}`);
      this.playbackData = await res.json();
      
      try {
        const anomaliesRes = await fetch(`/data/anomalies_data.json`);
        this.anomaliesData = await anomaliesRes.json();
      } catch(e) {
        console.warn("No anomalies_data.json found");
        this.anomaliesData = [];
      }
      
      this.zones = Object.keys(this.playbackData).map(hex => {
        const fallbackName = `Khu vực ${hex.substring(hex.length - 5).toUpperCase()}`;
        const mappedName = zoneNames[hex] || fallbackName;
        return {
          id: hex,
          lat: this.playbackData[hex].lat,
          lng: this.playbackData[hex].lng,
          is_active: true,
          name: mappedName,
          nameEn: mappedName,
          demandIndex: 0,
          activeFleet: 0,
          status: 'balanced',
          description: `Playback Data (${scenarioFileName})`,
          budget: 50000000,
          weather: { temp: 31, condition: 'Nắng nhẹ' },
          subsidyCoefficient: 1.0
        };
      });
      
      this.syncZonesToDatabase();
      this.broadcast();
    } catch (e) {
      console.error("Failed to load scenario", e);
    }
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
          return { ...z, is_active: dbZone.is_active, name: z.name, nameEn: z.name };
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

  getRandomNoise(min = -5, max = 5) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  tick() {
    if (this.isPaused || !this.playbackData) return;

    // Advance simulated clock
    const minutesAdded = (2 * this.speedMultiplier) / 60;
    this.simulatedMinutes = (this.simulatedMinutes + minutesAdded) % (24 * 60);

    const currentHour = Math.floor(this.simulatedMinutes / 60) % 24;
    const nextHour = (currentHour + 1) % 24;
    const fraction = (this.simulatedMinutes % 60) / 60.0;

    // Dynamic Vehicle Flow & Demand Simulation (L4 Interpolation)
    this.zones = this.zones.map((zone) => {
      if (!zone.is_active) return zone; // Skip processing for inactive zones

      const data = this.playbackData[zone.id]?.data;
      if (!data) return zone;
      
      const curr = data[currentHour];
      const next = data[nextHour];
      
      // L4: Linear Interpolation for smooth playback transitions
      const demand = Math.round(curr.req + (next.req - curr.req) * fraction);
      const idleCars = Math.round(curr.idle + (next.idle - curr.idle) * fraction);

      // Compute Supply-Demand Gap & Status
      const expectedFleetNeeded = demand / 2.0; 
      const supplyRatio = expectedFleetNeeded > 0 ? (idleCars / expectedFleetNeeded) : 1;

      let newStatus = 'balanced';
      if (supplyRatio < 0.65 || demand >= 85) {
        newStatus = 'deficit';
      } else if (supplyRatio > 1.35 && demand <= 35) {
        newStatus = 'surplus';
      } else if (supplyRatio < 0.95 || demand >= 60) {
        newStatus = 'watch';
      }

      return {
        ...zone,
        demandIndex: demand,
        activeFleet: idleCars, 
        status: newStatus
      };
    });

    // Update Active Anomalies for this hour
    if (this.anomaliesData && this.anomaliesData.length > 0) {
      const currentHourAnomalies = this.anomaliesData.filter(a => a.hour === currentHour);
      this.activeAnomalies = currentHourAnomalies;
      
      // Auto-pause if anomalies detected and we haven't paused for this hour yet
      if (currentHourAnomalies.length > 0 && this.lastPausedHour !== currentHour) {
        this.isPaused = true;
        this.lastPausedHour = currentHour;
        console.log(`[Simulator] Auto-paused for anomalies at hour ${currentHour}. Awaiting AI Agent...`);
      }
    }

    // Buffer the current tick state for all zones (Optional: disable in Playback to save DB)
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
      activeAnomalies: this.activeAnomalies,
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
      activeAnomalies: this.activeAnomalies,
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
