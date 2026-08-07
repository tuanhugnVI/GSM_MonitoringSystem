import React, { useState } from 'react';
import { MapContainer, TileLayer, Polygon, Polyline, useMapEvents } from 'react-leaflet';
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
  selectedZoneId,
  onSelectZone,
  commands = [],
  lang = 'vi',
  layerToggles = { hexGrid: true, flowArcs: true, chargers: true },
  forecastTime = 'live',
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

  const handleMapClick = (latlng) => {
    const { lat, lng } = latlng;
    const newZoneName = prompt(lang === 'vi' ? 'Nhập tên khu vực mới:' : 'Enter new zone name:');
    if (newZoneName) {
      const newZone = {
        id: `zone-${Date.now()}`,
        name: newZoneName,
        nameEn: newZoneName,
        status: 'watch',
        lat: lat,
        lng: lng,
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
      setIsDrawingMode(false);
    }
  };

  const getZoneColor = (zone) => {
    if (zone.status === 'surplus') return '#10b981'; // emerald
    if (zone.status === 'deficit') return '#ba1a1a'; // red
    if (zone.status === 'watch') return '#c79d15'; // amber
    return '#6c7a71'; // balanced/gray
  };

  return (
    <div className="absolute inset-0 z-0">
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

        {/* Render H3 Hexagons */}
        {layerToggles.hexGrid && zones.map((zone) => {
          const h3Index = latLngToCell(zone.lat, zone.lng, 7);
          const hexBoundary = cellToBoundary(h3Index);
          const isSelected = selectedZoneId === zone.id;
          const color = getZoneColor(zone);

          return (
            <Polygon 
              key={zone.id} 
              positions={hexBoundary} 
              pathOptions={{ 
                color: color, 
                fillColor: color, 
                fillOpacity: isSelected ? 0.6 : 0.3,
                weight: isSelected ? 3 : 1
              }}
              eventHandlers={{
                click: () => onSelectZone && onSelectZone(zone),
                mouseover: (e) => {
                  setHoveredZone(zone);
                  setHoverPos({ x: e.originalEvent.clientX, y: e.originalEvent.clientY });
                },
                mousemove: (e) => {
                  setHoverPos({ x: e.originalEvent.clientX, y: e.originalEvent.clientY });
                },
                mouseout: () => setHoveredZone(null)
              }}
            />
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

      {/* Draw Mode Control */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-[400] flex flex-col items-center">
        <button 
          onClick={() => setIsDrawingMode(!isDrawingMode)}
          className={`px-5 py-3 rounded-full text-sm font-bold uppercase tracking-wider shadow-2xl transition-all border-2 ${isDrawingMode ? 'bg-[#006c49] text-white border-[#26fedc] animate-pulse' : 'bg-white text-[#006c49] border-[#006c49] hover:bg-gray-50'}`}
        >
          {isDrawingMode ? (lang === 'vi' ? 'Hủy đặt Zone' : 'Cancel') : (lang === 'vi' ? '+ Đặt Zone H3 Mới' : '+ New H3 Zone')}
        </button>
        {isDrawingMode && (
          <div className="mt-3 text-[11px] font-mono bg-[#1b1b1b]/90 text-white px-4 py-2 rounded-lg shadow-xl backdrop-blur-sm text-center">
            {lang === 'vi' ? 'Click vào vị trí bất kỳ trên bản đồ để đặt grid lục giác chuẩn H3.' : 'Click anywhere on map to place a standard H3 hex grid.'}
          </div>
        )}
      </div>

      {/* Hover Tooltip */}
      {hoveredZone && (
        <div
          className="absolute z-[1000] pointer-events-none glass-panel px-3 py-2 rounded-xl shadow-2xl border border-white/80 transition-all duration-75"
          style={{ left: `${hoverPos.x + 15}px`, top: `${hoverPos.y + 15}px` }}
        >
          <div className="font-bold text-xs text-[#006c49] mb-1">{lang === 'vi' ? hoveredZone.name : hoveredZone.nameEn}</div>
          <div className="text-[11px] text-[#3c4a42] font-mono mb-0.5">
            {lang === 'vi' ? 'Xe sẵn có:' : 'Active Fleet:'} <strong className="text-gray-900">{hoveredZone.activeFleet} xe</strong>
          </div>
          <div className="text-[11px] text-[#3c4a42] font-mono">
            {lang === 'vi' ? 'Nhu cầu hiện tại:' : 'Current Demand:'} <strong className="text-amber-600">{hoveredZone.demandIndex}/100</strong>
          </div>
        </div>
      )}
    </div>
  );
}
