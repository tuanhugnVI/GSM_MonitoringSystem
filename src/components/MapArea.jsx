import React, { useState } from 'react';
import { MapContainer, TileLayer, Polygon, Polyline, useMapEvents, Tooltip, Popup } from 'react-leaflet';
import { latLngToCell, cellToBoundary } from 'h3-js';

// Map event handler for adding new zones
function ClickHandler({ onMapClick, isDrawing }) {
  useMapEvents({
    click(e) {
      if (isDrawing) {
        onMapClick(e.latlng);
      }
    }
  });
  return null;
}

export default function MapArea({
  zones = [],
  allZones = [],
  res9Cells = [],
  selectedZoneId,
  onSelectZone,
  commands = [],
  lang = 'vi',
  layerToggles = { hexGrid: true, hexGridRes9: true, flowArcs: true, chargers: true },
  heatmapMode = 'gap',
  forecastTime = 'live',
  activeAnomalies = [],
  onToggleZoneVisibility,
  onRenameZone,
  onAddZone
}) {
  const [hoveredZone, setHoveredZone] = useState(null);
  const [hoverPos, setHoverPos] = useState({ x: 0, y: 0 });
  const [isDrawingMode, setIsDrawingMode] = useState(false);

  const evChargers = [
    { id: 'ch-1', name: 'Vincom Ba Đình', lat: 21.0315, lng: 105.8207, status: 'busy' },
    { id: 'ch-2', name: 'Tây Hồ Waterpark', lat: 21.0692, lng: 105.8238, status: 'available' },
    { id: 'ch-3', name: 'Keangnam', lat: 21.0168, lng: 105.7842, status: 'available' },
    { id: 'ch-4', name: 'Royal City', lat: 21.0028, lng: 105.8156, status: 'busy' },
    { id: 'ch-5', name: 'Times City', lat: 20.9952, lng: 105.8672, status: 'available' },
  ];

  const [pendingLatLng, setPendingLatLng] = useState(null);
  const [newZoneNameInput, setNewZoneNameInput] = useState('');

  const handleMapClick = (latlng) => {
    setPendingLatLng(latlng);
    setNewZoneNameInput('');
  };

  const handleConfirmCreateZone = (e) => {
    e.preventDefault();
    if (!newZoneNameInput.trim() || !pendingLatLng) return;

    const newZone = {
      id: `zone-${Date.now()}`,
      name: newZoneNameInput.trim(),
      nameEn: newZoneNameInput.trim(),
      status: 'watch',
      lat: pendingLatLng.lat,
      lng: pendingLatLng.lng,
      surplusCount: 0,
      activeFleet: 10,
      targetFleet: 10,
      demandIndex: 50,
      subsidyCoefficient: 1.0,
      budget: 50000000,
      weather: { temp: 30, condition: 'Tốt' },
      description: 'Khu vực mới được thêm thủ công.'
    };

    if (onAddZone) onAddZone(newZone);
    setPendingLatLng(null);
    setIsDrawingMode(false);
  };

  // Color dynamic calculator based on heatmapMode
  const getDynamicColor = (demand = 50, fleet = 15, mode = 'gap') => {
    if (mode === 'demand') {
      // Demand: 0 (Green) -> 100 (Red)
      const hue = Math.max(0, Math.min(120, (1 - demand / 100) * 120));
      return `hsl(${hue}, 85%, 45%)`;
    }

    if (mode === 'supply') {
      // Supply (Xe rảnh): 0-5 xe (Red - Thiếu xe rảnh) -> 10-15 xe (Yellow) -> 20+ xe (Green - Dồi dào xe rảnh)
      const ratio = Math.min(1, Math.max(0, fleet / 22));
      const hue = ratio * 120; // 0 (Red) to 120 (Green)
      return `hsl(${hue}, 85%, 45%)`;
    }

    // Gap mode (Supply-Demand Ratio) using continuous HSL gradient from Green to Red
    const expectedDemandFleet = demand / 2.0;
    const ratio = expectedDemandFleet > 0 ? fleet / expectedDemandFleet : 1;

    // ratio < 0.6 is severe deficit (red, hue 0)
    // ratio > 1.2 is surplus (green, hue 120)
    // We map ratio from 0.4 to 1.2 into hue 0 to 120
    const mappedRatio = Math.max(0, Math.min(1, (ratio - 0.4) / 0.8));
    const hue = mappedRatio * 120;
    return `hsl(${hue}, 85%, 45%)`;
  };

  const getZoneColor = (zone) => {
    return getDynamicColor(zone.demandIndex || 50, zone.activeFleet || 10, heatmapMode);
  };

  return (
    <div className="absolute inset-0 z-0">
      
      {/* Anomalies Overlay */}
      {activeAnomalies && activeAnomalies.length > 0 && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] bg-red-600/90 text-white px-6 py-3 rounded-lg shadow-2xl backdrop-blur-sm border border-red-400 flex flex-col items-center pointer-events-none animate-pulse">
          <div className="font-bold text-lg flex items-center gap-2">
            <span>⚠️</span> {lang === 'vi' ? 'PHÁT HIỆN BẤT THƯỜNG' : 'ANOMALY DETECTED'} ({activeAnomalies.length})
          </div>
          <div className="text-sm opacity-90 mt-1 max-w-lg text-center">
            {activeAnomalies.slice(0, 2).map((a, i) => {
              const zone = (allZones && allZones.length > 0 ? allZones : zones).find(z => z.id === a.hex_id);
              const zoneName = zone ? (lang === 'vi' ? zone.name : zone.nameEn) : 'Khu vực';
              return (
                <div key={i} className="mb-1">
                  <span className="font-bold bg-white/20 px-1 rounded mr-1">[{a.layer}] {zoneName}:</span>
                  {a.message}
                </div>
              );
            })}
            {activeAnomalies.length > 2 && <div>...và {activeAnomalies.length - 2} bất thường khác</div>}
          </div>
        </div>
      )}

      <MapContainer 
        center={[21.0285, 105.8542]} 
        zoom={12} 
        style={{ width: '100%', height: '100%' }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />

        <ClickHandler onMapClick={handleMapClick} isDrawing={isDrawingMode} />

        {/* Render H3 Res 9 Micro Heatmap Layer */}
        {!isDrawingMode && layerToggles.hexGridRes9 && res9Cells.map((cell) => {
          const cellColor = getDynamicColor(cell.demandIndex, cell.activeFleet || 15, heatmapMode);
          return (
            <Polygon
              key={cell.h3Index}
              positions={cell.boundary}
              pathOptions={{
                color: cellColor,
                fillColor: cellColor,
                fillOpacity: 0.5,
                weight: 0.5
              }}
            />
          );
        })}

        {/* Render H3 Hexagons (Res 7) */}
        {(isDrawingMode ? allZones : zones).map((zone) => {
          const h3Index = latLngToCell(zone.lat, zone.lng, 7);
          const hexBoundary = cellToBoundary(h3Index);
          const isSelected = selectedZoneId === zone.id;
          
          let color = getZoneColor(zone);
          let fillOpacity = isSelected ? 0.6 : 0.35;
          let dashArray = undefined;
          let weight = isSelected ? 3 : 2;
          let isAnomaly = false;

          if (!isDrawingMode && activeAnomalies && activeAnomalies.length > 0) {
            const anomaly = activeAnomalies.find(a => a.hex_id === zone.id);
            if (anomaly) {
              isAnomaly = true;
              weight = 4;
              dashArray = '5, 5';
              if (anomaly.severity === 'critical') color = '#ef4444';
              else if (anomaly.severity === 'high') color = '#f97316';
              else color = '#eab308';
            }
          }

          if (isDrawingMode) {
            if (!zone.is_active) {
              color = '#6b7280'; // darker gray for better visibility
              fillOpacity = 0.05;
              dashArray = '5, 5';
              weight = 2; // Increase weight so border is visible
            } else {
              color = '#006c49'; // GSM green
              fillOpacity = 0.1; // Slightly more visible fill
              weight = isSelected ? 3 : 2;
            }
          }

          return (
            <Polygon 
              key={zone.id} 
              positions={hexBoundary} 
              pathOptions={{ 
                color: color, 
                fillColor: color, 
                fillOpacity: fillOpacity,
                weight: weight,
                dashArray: dashArray
              }}
              eventHandlers={{
                click: (e) => {
                  if (!isDrawingMode) {
                    onSelectZone && onSelectZone(zone);
                  }
                },
                mouseover: (e) => {
                  if (!isDrawingMode) {
                    setHoveredZone(zone);
                    setHoverPos({ x: e.originalEvent.clientX, y: e.originalEvent.clientY });
                  }
                },
                mousemove: (e) => {
                  if (!isDrawingMode) {
                    setHoverPos({ x: e.originalEvent.clientX, y: e.originalEvent.clientY });
                  }
                },
                mouseout: () => setHoveredZone(null)
              }}
            >
              {isDrawingMode && (
                <>
                  {zone.is_active && (
                    <Tooltip permanent direction="center" className="bg-transparent border-none shadow-none text-[10px] font-bold text-shadow-sm opacity-90" opacity={1}>
                      <span className={isAnomaly ? "text-red-500 font-extrabold text-sm bg-white/50 px-1 rounded" : "text-[#006c49]"}>
                        {isAnomaly ? '⚠ ' : ''}{lang === 'vi' ? zone.name : zone.nameEn}
                      </span>
                    </Tooltip>
                  )}
                  <Popup>
                    <div className="flex flex-col gap-2 p-1 min-w-[200px]">
                      <div className="text-xs font-bold text-gray-500 mb-1">
                        {lang === 'vi' ? 'Quản lý Khu vực' : 'Manage Zone'}
                      </div>
                      <div className="flex items-center gap-2">
                        <input 
                          type="text" 
                          defaultValue={lang === 'vi' ? zone.name : zone.nameEn} 
                          placeholder={lang === 'vi' ? zone.name : zone.nameEn}
                          onFocus={(e) => { e.target.value = ''; }}
                          onBlur={(e) => { 
                            if (e.target.value.trim() === '') e.target.value = (lang === 'vi' ? zone.name : zone.nameEn);
                            else if (e.target.value !== (lang === 'vi' ? zone.name : zone.nameEn)) onRenameZone && onRenameZone(zone.id, e.target.value); 
                          }}
                          className="text-[12px] font-bold text-[#3c4a42] bg-gray-100 border-none outline-none w-full focus:bg-white focus:ring-2 ring-[#006c49] rounded px-2 py-1 placeholder-gray-400"
                        />
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            if (onToggleZoneVisibility) onToggleZoneVisibility(zone.id);
                          }}
                          className={`p-2 rounded-md transition-colors flex-shrink-0 ${zone.is_active ? 'text-white bg-[#006c49] hover:bg-[#005a3c]' : 'text-gray-600 bg-gray-200 hover:bg-gray-300'}`}
                          title={zone.is_active ? 'Ẩn Zone' : 'Hiện Zone'}
                        >
                          {zone.is_active ? (
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                          ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                          )}
                        </button>
                      </div>
                    </div>
                  </Popup>
                </>
              )}
            </Polygon>
          );
        })}

        {/* Render Flow Arcs (Polylines for simplicity in Leaflet) */}
        {layerToggles.flowArcs && commands.filter(c => c.status === 'active').map((cmd) => {
          const sourceZone = zones.find(z => z.id === cmd.sourceZoneId);
          const targetZone = zones.find(z => z.id === cmd.targetZoneId);
          if (!sourceZone || !targetZone) return null;

          return (
            <Polyline 
              key={cmd.id} 
              positions={[
                [sourceZone.lat, sourceZone.lng],
                [targetZone.lat, targetZone.lng]
              ]} 
              pathOptions={{ color: '#26fedc', weight: 4, dashArray: '10, 10' }} 
              className="animate-pulse"
            />
          );
        })}

        {/* Render Chargers */}
        {layerToggles.chargers && evChargers.map((ch) => (
          <Polygon 
            key={ch.id} 
            positions={cellToBoundary(latLngToCell(ch.lat, ch.lng, 9))}
            pathOptions={{ 
              color: ch.status === 'available' ? '#10b981' : '#c79d15', 
              fillOpacity: 0.8,
              weight: 2
            }}
          />
        ))}

      </MapContainer>

      {/* Zone Manager Control Panel */}
      <div className="absolute bottom-8 right-8 z-[500] pointer-events-auto flex flex-col items-end">
        <button 
          onClick={() => setIsDrawingMode(!isDrawingMode)}
          className="px-5 py-3 rounded-full text-xs font-bold uppercase tracking-wider shadow-2xl transition-all border-2 flex items-center gap-2 bg-white text-[#006c49] border-[#006c49] hover:bg-[#006c49] hover:text-white"
        >
          <span>{lang === 'vi' ? 'Quản lý Khu vực' : 'Zone Manager'}</span>
        </button>
      </div>

      {/* Hover Tooltip */}
      {hoveredZone && (() => {
        const expectedFleet = (hoveredZone.demandIndex || 50) / 3.5;
        const ratio = expectedFleet > 0 ? (hoveredZone.activeFleet / expectedFleet) : 1;
        const ffrPercent = Math.min(100, Math.round(ratio * 90));

        return (
          <div
            className="absolute z-[1000] pointer-events-none glass-panel px-3.5 py-2.5 rounded-xl shadow-2xl border border-white/80 transition-all duration-75 space-y-1"
            style={{ left: `${hoverPos.x + 15}px`, top: `${hoverPos.y + 15}px` }}
          >
            <div className="font-bold text-xs text-[#006c49] flex items-center justify-between gap-3 border-b border-black/5 pb-1">
              <span>{lang === 'vi' ? hoveredZone.name : hoveredZone.nameEn}</span>
              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${ratio < 0.6 ? 'bg-red-100 text-red-700' : ratio > 1.3 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                {ratio < 0.6 ? (lang === 'vi' ? 'Thiếu hụt xe' : 'Deficit') : ratio > 1.3 ? (lang === 'vi' ? 'Dư thừa xe' : 'Surplus') : (lang === 'vi' ? 'Cân bằng' : 'Balanced')}
              </span>
            </div>
            <div className="text-[11px] text-[#3c4a42] font-mono flex items-center justify-between gap-3">
              <span>{lang === 'vi' ? 'Xe sẵn có (Cung):' : 'Active Fleet:'}</span>
              <strong className="text-gray-900">{hoveredZone.activeFleet} xe</strong>
            </div>
            <div className="text-[11px] text-[#3c4a42] font-mono flex items-center justify-between gap-3">
              <span>{lang === 'vi' ? 'Nhu cầu (Demand):' : 'Current Demand:'}</span>
              <strong className="text-amber-600">{hoveredZone.demandIndex}/100</strong>
            </div>
            <div className="text-[11px] text-[#3c4a42] font-mono flex items-center justify-between gap-3 border-t border-black/5 pt-1">
              <span>{lang === 'vi' ? 'Tỷ lệ đáp ứng (FFR):' : 'Fulfillment Rate:'}</span>
              <strong className={ffrPercent < 70 ? 'text-red-600' : 'text-emerald-600'}>{ffrPercent}%</strong>
            </div>
          </div>
        );
      })()}

      {/* Create Zone Dialog Modal */}
      {pendingLatLng && (
        <div className="fixed inset-0 z-[2000] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 pointer-events-auto">
          <form onSubmit={handleConfirmCreateZone} className="glass-panel w-full max-w-sm p-6 rounded-2xl shadow-2xl border border-white/80 space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-black/10 pb-3">
              <h3 className="font-bold text-base text-[#006c49] font-headline-md">
                {lang === 'vi' ? 'Tạo Zone H3 Mới' : 'Create New H3 Zone'}
              </h3>
              <button type="button" onClick={() => setPendingLatLng(null)} className="text-gray-400 hover:text-gray-600 font-bold text-sm">✕</button>
            </div>
            
            <div>
              <label className="block text-xs font-mono text-gray-600 mb-1.5 font-bold">
                {lang === 'vi' ? 'Tên Khu Vực:' : 'Zone Name:'}
              </label>
              <input
                type="text"
                value={newZoneNameInput}
                onChange={(e) => setNewZoneNameInput(e.target.value)}
                placeholder={lang === 'vi' ? 'Ví dụ: Thanh Xuân, Nam Từ Liêm...' : 'E.g. Thanh Xuan...'}
                className="w-full px-3 py-2 bg-white/80 border border-gray-300 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#006c49]"
                autoFocus
              />
            </div>

            <div className="text-[11px] font-mono text-gray-500 bg-gray-50 p-2.5 rounded-lg border border-gray-200">
              Tọa độ: {pendingLatLng.lat.toFixed(4)}, {pendingLatLng.lng.toFixed(4)} (Lưới Hex Resolution 7)
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingLatLng(null)}
                className="flex-1 py-2 rounded-xl text-xs font-mono font-bold border border-gray-300 text-gray-600 hover:bg-gray-100 transition-colors"
              >
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={!newZoneNameInput.trim()}
                className="flex-1 py-2 rounded-xl text-xs font-mono font-bold bg-[#006c49] text-white hover:bg-[#005236] transition-colors shadow-md disabled:opacity-50"
              >
                {lang === 'vi' ? 'Tạo Zone' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
