import { useEffect, useMemo } from 'react';
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  Marker,
  CircleMarker,
  Tooltip,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import bbox from '@turf/bbox';
import pointOnFeature from '@turf/point-on-feature';
import 'leaflet/dist/leaflet.css';
import { AMHARA_WOREDA_CENTROIDS, findWoredaByProperties } from '../../data/amharaWoredaCentroids';
import { getConditionMeta } from '../../data/gisDemoData';
import { Crosshair } from 'lucide-react';

// Compute initial bounds strictly from the supplied Amhara woreda centroid dataset
function computeCentroidBounds(centroids) {
  if (!centroids.length) {
    return [[8.9, 35.8], [13.5, 40.1]];
  }
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLon = Infinity;
  let maxLon = -Infinity;
  centroids.forEach((w) => {
    if (w.lat < minLat) minLat = w.lat;
    if (w.lat > maxLat) maxLat = w.lat;
    if (w.lon < minLon) minLon = w.lon;
    if (w.lon > maxLon) maxLon = w.lon;
  });
  return [
    [minLat, minLon],
    [maxLat, maxLon],
  ];
}

// Compute bounds from GeoJSON FeatureCollection using Turf bbox (lon/lat -> Leaflet lat/lon)
function computeGeoJsonBounds(geoJson) {
  try {
    const [minLon, minLat, maxLon, maxLat] = bbox(geoJson);
    if ([minLon, minLat, maxLon, maxLat].every((n) => Number.isFinite(n))) {
      return [
        [minLat, minLon],
        [maxLat, maxLon],
      ];
    }
  } catch (e) {
    console.warn('Could not compute GeoJSON bbox:', e);
  }
  return null;
}

// Safely extract representative point [lat, lon] for a GeoJSON feature using Turf
export function getFeatureRepresentativeLatLng(feature) {
  const matched = findWoredaByProperties(feature?.properties || {});
  if (matched) return [matched.lat, matched.lon];
  try {
    const pt = pointOnFeature(feature);
    const [lon, lat] = pt.geometry.coordinates;
    if (Number.isFinite(lat) && Number.isFinite(lon)) return [lat, lon];
  } catch (e) {
    console.warn('pointOnFeature failed:', e);
  }
  return null;
}

function buildClusterIcon({ count, color, isSelected, hasAlert }) {
  const size = count >= 10 ? 46 : count >= 4 ? 42 : 38;
  const ring = isSelected
    ? `box-shadow: 0 0 0 5px ${color}44, 0 0 0 3px #ffffff, 0 6px 18px rgba(15,23,42,0.28); transform: scale(1.1);`
    : `box-shadow: 0 0 0 3px #ffffff, 0 4px 12px rgba(15,23,42,0.22);`;
  const alertDot = hasAlert
    ? `<span style="position:absolute;top:-3px;right:-3px;width:11px;height:11px;border-radius:50%;background:#155dfc;border:2px solid #ffffff;"></span>`
    : '';
  const textColor = color === '#eab308' ? '#1e293b' : '#ffffff';

  return L.divIcon({
    className: 'solcare-gis-cluster-icon',
    html: `<div style="position:relative;width:${size}px;height:${size}px;border-radius:50%;background:${color};color:${textColor};display:flex;align-items:center;justify-content:center;font-weight:800;font-size:${count >= 10 ? 13 : 14}px;font-family:'Plus Jakarta Sans','Inter',sans-serif;transition:transform 0.15s ease;${ring}">${count}${alertDot}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function MapViewController({ bounds, focusPoint, fitTrigger }) {
  const map = useMap();

  useEffect(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [28, 28], maxZoom: 11 });
    }
  }, [map, bounds, fitTrigger]);

  useEffect(() => {
    if (focusPoint && Number.isFinite(focusPoint[0]) && Number.isFinite(focusPoint[1])) {
      map.flyTo(focusPoint, Math.max(map.getZoom(), 9), { duration: 0.6 });
    }
  }, [map, focusPoint]);

  return null;
}

export default function AmharaGisMap({
  boundaryGeoJson,
  woredaSummaries = [],
  selectedWoredaGid3,
  onSelectWoreda,
  showAllCentroids = true,
  fitTrigger = 0,
  onRequestFitBounds,
  geoJsonVersion = 0,
}) {
  const initialBounds = useMemo(() => {
    if (boundaryGeoJson) {
      const gjBounds = computeGeoJsonBounds(boundaryGeoJson);
      if (gjBounds) return gjBounds;
    }
    return computeCentroidBounds(AMHARA_WOREDA_CENTROIDS);
  }, [boundaryGeoJson]);

  const summaryByGid3 = useMemo(() => {
    const map = new Map();
    woredaSummaries.forEach((s) => map.set(s.gid3, s));
    return map;
  }, [woredaSummaries]);

  const focusPoint = useMemo(() => {
    if (!selectedWoredaGid3) return null;
    const summary = summaryByGid3.get(selectedWoredaGid3);
    if (summary) return [summary.lat, summary.lon];
    const w = AMHARA_WOREDA_CENTROIDS.find((c) => c.gid3 === selectedWoredaGid3);
    return w ? [w.lat, w.lon] : null;
  }, [selectedWoredaGid3, summaryByGid3]);

  const monitoredGids = useMemo(
    () => new Set(woredaSummaries.filter((s) => s.equipmentCount > 0 || s.facilityCount > 0).map((s) => s.gid3)),
    [woredaSummaries]
  );

  // GeoJSON layer styling
  const styleGeoJsonFeature = (feature) => {
    const matched = findWoredaByProperties(feature?.properties || {});
    const summary = matched ? summaryByGid3.get(matched.gid3) : null;
    const isSelected = matched && matched.gid3 === selectedWoredaGid3;

    if (summary && summary.worstCondition) {
      const meta = getConditionMeta(summary.worstCondition);
      return {
        color: isSelected ? '#0f172a' : meta.color,
        weight: isSelected ? 2.8 : 1.8,
        fillColor: meta.color,
        fillOpacity: isSelected ? 0.34 : 0.2,
      };
    }

    return {
      color: isSelected ? '#155dfc' : '#64748b',
      weight: isSelected ? 2.4 : 0.85,
      fillColor: isSelected ? '#93c5fd' : '#e2e8f0',
      fillOpacity: isSelected ? 0.28 : 0.14,
    };
  };

  const onEachGeoJsonFeature = (feature, layer) => {
    const props = feature?.properties || {};
    const matched = findWoredaByProperties(props);
    const wLabel = matched?.woredaLabel || props.NAME_3 || props.ADM3_EN || props.WOREDA || 'Woreda';
    const zLabel = matched?.zoneLabel || props.NAME_2 || props.ADM2_EN || props.ZONE || '';
    const summary = matched ? summaryByGid3.get(matched.gid3) : null;

    const tooltipHtml = summary && summary.equipmentCount > 0
      ? `<strong>${wLabel}</strong>${zLabel ? `<br/><span style="color:#64748b">${zLabel}</span>` : ''}<br/><span style="font-weight:700;color:${getConditionMeta(summary.worstCondition).color}">${summary.equipmentCount} equipment · ${summary.worstCondition}</span>`
      : `<strong>${wLabel}</strong>${zLabel ? `<br/><span style="color:#64748b">${zLabel}</span>` : ''}<br/><span style="color:#94a3b8">No registered facilities</span>`;

    layer.bindTooltip(tooltipHtml, { sticky: true, direction: 'top', opacity: 0.96 });

    layer.on({
      mouseover: (e) => {
        const l = e.target;
        l.setStyle({ weight: 2.6, fillOpacity: 0.36 });
      },
      mouseout: (e) => {
        const l = e.target;
        l.setStyle(styleGeoJsonFeature(feature));
      },
      click: () => {
        if (matched) {
          onSelectWoreda(matched.gid3);
        } else {
          const rep = getFeatureRepresentativeLatLng(feature);
          onSelectWoreda(props.GID_3 || wLabel, {
            gid3: props.GID_3 || wLabel,
            woreda: props.NAME_3 || wLabel,
            woredaLabel: wLabel,
            zone: props.NAME_2 || zLabel,
            zoneLabel: zLabel,
            lat: rep ? rep[0] : 11.5,
            lon: rep ? rep[1] : 37.8,
          });
        }
      },
    });
  };

  return (
    <div className="gis-map-shell">
      <MapContainer
        bounds={initialBounds}
        scrollWheelZoom={true}
        zoomControl={true}
        className="gis-leaflet-container"
        style={{ width: '100%', height: '100%', minHeight: 540 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="gis-pale-tiles"
        />

        <MapViewController
          bounds={initialBounds}
          focusPoint={focusPoint}
          fitTrigger={fitTrigger}
        />

        {/* Real Amhara Woreda Polygon Boundaries (rendered whenever GeoJSON is loaded) */}
        {boundaryGeoJson && (
          <GeoJSON
            key={`amhara-geojson-${geoJsonVersion}-${selectedWoredaGid3 || 'none'}-${woredaSummaries.map((s) => `${s.gid3}:${s.worstCondition}:${s.equipmentCount}`).join('|')}`}
            data={boundaryGeoJson}
            style={styleGeoJsonFeature}
            onEachFeature={onEachGeoJsonFeature}
          />
        )}

        {/* Reference Centroids for All 129 Real Amhara Woredas */}
        {showAllCentroids &&
          AMHARA_WOREDA_CENTROIDS.filter((w) => !monitoredGids.has(w.gid3)).map((w) => {
            const isSelected = selectedWoredaGid3 === w.gid3;
            return (
              <CircleMarker
                key={`ref-${w.gid3}`}
                center={[w.lat, w.lon]}
                radius={isSelected ? 7 : 4}
                pathOptions={{
                  color: isSelected ? '#155dfc' : '#94a3b8',
                  weight: isSelected ? 2.5 : 1,
                  fillColor: isSelected ? '#3b82f6' : '#cbd5e1',
                  fillOpacity: isSelected ? 0.9 : 0.55,
                }}
                eventHandlers={{
                  click: () => onSelectWoreda(w.gid3),
                }}
              >
                <Tooltip direction="top" offset={[0, -4]}>
                  <div style={{ fontSize: 11, lineHeight: 1.35 }}>
                    <strong>{w.woredaLabel}</strong>
                    <div style={{ color: '#64748b' }}>{w.zoneLabel} · {w.gid3}</div>
                    <div style={{ color: '#94a3b8' }}>Unmonitored woreda</div>
                  </div>
                </Tooltip>
              </CircleMarker>
            );
          })}

        {/* Condition-Coded Woreda Cluster Markers (SEDMS visual style) */}
        {woredaSummaries
          .filter((s) => s.equipmentCount > 0 || s.facilityCount > 0)
          .map((summary) => {
            const meta = getConditionMeta(summary.worstCondition || 'Functional');
            const isSelected = selectedWoredaGid3 === summary.gid3;
            const hasAlert = summary.pendingRequestsCount > 0 || summary.openIssuesCount > 0;
            const badgeCount = summary.equipmentCount || summary.facilityCount;

            return (
              <Marker
                key={`cluster-${summary.gid3}`}
                position={[summary.lat, summary.lon]}
                icon={buildClusterIcon({
                  count: badgeCount,
                  color: meta.color,
                  isSelected,
                  hasAlert,
                })}
                zIndexOffset={isSelected ? 900 : meta.severity * 100}
                eventHandlers={{
                  click: () => onSelectWoreda(summary.gid3),
                }}
              >
                <Tooltip direction="top" offset={[0, -18]}>
                  <div style={{ fontSize: 12, lineHeight: 1.4, minWidth: 165 }}>
                    <strong style={{ color: '#0f172a' }}>{summary.woredaLabel}</strong>
                    <div style={{ color: '#64748b', fontSize: 11 }}>{summary.zoneLabel}</div>
                    <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: meta.color, display: 'inline-block' }} />
                      <span style={{ fontWeight: 700, color: meta.darkText }}>{summary.worstCondition || 'No Equipment'}</span>
                    </div>
                    <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>
                      {summary.facilityCount} {summary.facilityCount === 1 ? 'facility' : 'facilities'} · {summary.equipmentCount} equipment
                    </div>
                    {(summary.pendingRequestsCount > 0 || summary.openIssuesCount > 0) && (
                      <div style={{ fontSize: 11, color: '#155dfc', fontWeight: 600, marginTop: 2 }}>
                        {summary.pendingRequestsCount} pending req · {summary.openIssuesCount} open issue
                      </div>
                    )}
                  </div>
                </Tooltip>
              </Marker>
            );
          })}
      </MapContainer>

      {/* Fit Amhara Region Button */}
      <button
        type="button"
        className="gis-map-fit-btn"
        onClick={onRequestFitBounds}
        title="Fit map to Amhara Region bounds"
      >
        <Crosshair size={14} />
        <span>Fit Region</span>
      </button>

      {/* Floating Legend (matching SEDMS condition color system) */}
      <div className="gis-map-legend">
        <div className="gis-legend-title">EQUIPMENT CONDITION</div>
        <div className="gis-legend-row">
          <span className="gis-legend-dot" style={{ background: '#10b981' }} />
          <span>Functional</span>
        </div>
        <div className="gis-legend-row">
          <span className="gis-legend-dot" style={{ background: '#eab308' }} />
          <span>Partially Functional</span>
        </div>
        <div className="gis-legend-row">
          <span className="gis-legend-dot" style={{ background: '#f43f5e' }} />
          <span>Non-functional</span>
        </div>
        <div className="gis-legend-row">
          <span className="gis-legend-dot" style={{ background: '#f97316' }} />
          <span>Abandoned / Missing</span>
        </div>
        <div className="gis-legend-divider" />
        <div className="gis-legend-note">
          <span className="gis-legend-dot-sm" style={{ background: '#155dfc' }} />
          <span>Blue dot = pending req / open issue</span>
        </div>
        <div className="gis-legend-note" style={{ color: '#64748b' }}>
          <span>Number = equipment records in woreda</span>
        </div>
      </div>
    </div>
  );
}
