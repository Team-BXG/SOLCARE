import { useState, useEffect, useMemo, useRef } from 'react';
import {
  MapPin,
  Upload,
  RotateCcw,
  Search,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Ban,
  Building2,
  Package,
  ClipboardList,
  Wrench,
  Layers,
  Info,
} from 'lucide-react';
import { useSolcare } from '../../context/SolcareContext';
import {
  AMHARA_WOREDA_CENTROIDS,
  AMHARA_ZONES,
  findWoredaByGid3,
} from '../../data/amharaWoredaCentroids';
import {
  EQUIPMENT_CONDITIONS,
  WORKFLOW_STATUSES,
  WORKFLOW_STATUS_META,
  PRIORITY_META,
  getConditionMeta,
  getWorstCondition,
} from '../../data/gisDemoData';
import AmharaGisMap from './AmharaGisMap';

export default function GisMonitoring() {
  const {
    gisFacilities,
    gisEquipment,
    gisRequests,
    gisIssues,
    updateGisRequestStatus,
    updateGisIssueStatus,
    updateEquipmentCondition,
    resetGisDemoData,
  } = useSolcare();

  const [selectedWoredaGid3, setSelectedWoredaGid3] = useState('ETH.3.10.9_1'); // GonderZuria by default (great demo)
  const [selectedEquipmentId, setSelectedEquipmentId] = useState(null);
  const [customWoredaMeta, setCustomWoredaMeta] = useState(null);
  const [conditionFilter, setConditionFilter] = useState('All');
  const [zoneFilter, setZoneFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAllCentroids, setShowAllCentroids] = useState(true);
  const [activeRegisterTab, setActiveRegisterTab] = useState('requests');
  const [fitTrigger, setFitTrigger] = useState(0);

  // Real GeoJSON boundary state (never approximated or fabricated!)
  const [boundaryGeoJson, setBoundaryGeoJson] = useState(null);
  const [geoJsonSource, setGeoJsonSource] = useState('none'); // 'none' | 'auto' | 'upload'
  const [geoJsonError, setGeoJsonError] = useState('');
  const [geoJsonVersion, setGeoJsonVersion] = useState(0);
  const [toast, setToast] = useState('');
  const fileInputRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  // Attempt auto-load of /data/amhara_woredas.geojson if user places the real file in frontend/public/data/
  useEffect(() => {
    let cancelled = false;
    fetch('/data/amhara_woredas.geojson')
      .then((res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((data) => {
        if (cancelled || !data) return;
        if (data.type === 'FeatureCollection' && Array.isArray(data.features) && data.features.length > 0) {
          setBoundaryGeoJson(data);
          setGeoJsonSource('auto');
          setGeoJsonVersion((v) => v + 1);
          setFitTrigger((t) => t + 1);
        }
      })
      .catch(() => {
        // Silent — file is optional until user provides real polygon GeoJSON
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUploadGeoJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGeoJsonError('');

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ''));
        if (parsed.type !== 'FeatureCollection' || !Array.isArray(parsed.features)) {
          setGeoJsonError('Invalid GeoJSON: expected a FeatureCollection with polygon features.');
          return;
        }
        const hasPolygons = parsed.features.some(
          (f) => f?.geometry?.type === 'Polygon' || f?.geometry?.type === 'MultiPolygon'
        );
        if (!hasPolygons) {
          setGeoJsonError('The selected file contains no Polygon or MultiPolygon boundaries.');
          return;
        }
        setBoundaryGeoJson(parsed);
        setGeoJsonSource('upload');
        setGeoJsonVersion((v) => v + 1);
        setFitTrigger((t) => t + 1);
        showToast(`Loaded ${parsed.features.length} woreda boundary polygons from ${file.name}`);
      } catch {
        setGeoJsonError('Could not parse file as JSON/GeoJSON. Please upload amhara_woredas.geojson.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Helper lookup maps
  const facilityById = useMemo(() => {
    const m = new Map();
    gisFacilities.forEach((f) => m.set(f.id, f));
    return m;
  }, [gisFacilities]);

  // Compute dynamic KPI summary cards from live centralized state
  const kpis = useMemo(() => {
    const monitoredWoredas = new Set(gisFacilities.map((f) => f.gid3)).size;
    const functional = gisEquipment.filter((e) => e.condition === 'Functional').length;
    const partiallyFunctional = gisEquipment.filter((e) => e.condition === 'Partially Functional').length;
    const nonFunctional = gisEquipment.filter((e) => e.condition === 'Non-functional').length;
    const abandoned = gisEquipment.filter((e) => e.condition === 'Abandoned').length;
    const pendingRequests = gisRequests.filter((r) => r.status === 'Pending').length;
    const openIssues = gisIssues.filter((i) => i.issueStatus !== 'Resolved').length;

    return {
      monitoredWoredas,
      registeredFacilities: gisFacilities.length,
      totalEquipment: gisEquipment.length,
      functional,
      partiallyFunctional,
      nonFunctional,
      abandoned,
      pendingRequests,
      openIssues,
    };
  }, [gisFacilities, gisEquipment, gisRequests, gisIssues]);

  // Build per-woreda summaries combining exact CSV centroids + live records
  const woredaSummaries = useMemo(() => {
    const map = new Map();

    const ensure = (gid3) => {
      if (map.has(gid3)) return map.get(gid3);
      const base = findWoredaByGid3(gid3);
      if (!base) return null;
      const entry = {
        ...base,
        facilities: [],
        equipment: [],
        requests: [],
        issues: [],
        facilityCount: 0,
        equipmentCount: 0,
        pendingRequestsCount: 0,
        openIssuesCount: 0,
        worstCondition: null,
        conditionCounts: {
          Functional: 0,
          'Partially Functional': 0,
          'Non-functional': 0,
          Abandoned: 0,
        },
        requestStatusCounts: {
          Pending: 0,
          Approved: 0,
          'In Progress': 0,
          Resolved: 0,
        },
      };
      map.set(gid3, entry);
      return entry;
    };

    gisFacilities.forEach((f) => {
      const e = ensure(f.gid3);
      if (e) e.facilities.push(f);
    });
    gisEquipment.forEach((eq) => {
      const e = ensure(eq.woredaGid3);
      if (e) e.equipment.push(eq);
    });
    gisRequests.forEach((r) => {
      const e = ensure(r.woredaGid3);
      if (e) e.requests.push(r);
    });
    gisIssues.forEach((i) => {
      const e = ensure(i.woredaGid3);
      if (e) e.issues.push(i);
    });

    return Array.from(map.values()).map((entry) => {
      entry.facilityCount = entry.facilities.length;
      entry.equipmentCount = entry.equipment.length;
      entry.equipment.forEach((eq) => {
        if (entry.conditionCounts[eq.condition] !== undefined) {
          entry.conditionCounts[eq.condition] += 1;
        }
      });
      entry.requests.forEach((req) => {
        if (entry.requestStatusCounts[req.status] !== undefined) {
          entry.requestStatusCounts[req.status] += 1;
        }
      });
      entry.pendingRequestsCount = entry.requestStatusCounts.Pending;
      entry.openIssuesCount = entry.issues.filter((i) => i.issueStatus !== 'Resolved').length;
      entry.worstCondition = getWorstCondition(entry.equipment);
      return entry;
    });
  }, [gisFacilities, gisEquipment, gisRequests, gisIssues]);

  // Apply search/zone/condition filters to visible map markers
  const filteredWoredaSummaries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return woredaSummaries.filter((s) => {
      if (zoneFilter !== 'All' && s.zone !== zoneFilter) return false;
      if (conditionFilter !== 'All') {
        const hasCondition = s.equipment.some((eq) => eq.condition === conditionFilter);
        if (!hasCondition) return false;
      }
      if (q) {
        const matchesWoreda =
          s.woredaLabel.toLowerCase().includes(q) ||
          s.zoneLabel.toLowerCase().includes(q) ||
          s.gid3.toLowerCase().includes(q);
        const matchesFac = s.facilities.some((f) => f.name.toLowerCase().includes(q));
        const matchesEq = s.equipment.some((eq) => eq.name.toLowerCase().includes(q));
        if (!matchesWoreda && !matchesFac && !matchesEq) return false;
      }
      return true;
    });
  }, [woredaSummaries, zoneFilter, conditionFilter, searchTerm]);

  // Active selected woreda detail object (works for both monitored AND unmonitored woredas!)
  const selectedWoreda = useMemo(() => {
    const monitored = woredaSummaries.find((s) => s.gid3 === selectedWoredaGid3);
    if (monitored) return monitored;
    const base = findWoredaByGid3(selectedWoredaGid3) || customWoredaMeta;
    if (!base) return null;
    return {
      ...base,
      facilities: [],
      equipment: [],
      requests: [],
      issues: [],
      facilityCount: 0,
      equipmentCount: 0,
      pendingRequestsCount: 0,
      openIssuesCount: 0,
      worstCondition: null,
      conditionCounts: {
        Functional: 0,
        'Partially Functional': 0,
        'Non-functional': 0,
        Abandoned: 0,
      },
      requestStatusCounts: {
        Pending: 0,
        Approved: 0,
        'In Progress': 0,
        Resolved: 0,
      },
    };
  }, [selectedWoredaGid3, woredaSummaries, customWoredaMeta]);

  const activeEquipmentDetail = useMemo(() => {
    if (!selectedWoreda || !selectedWoreda.equipment.length) return null;
    return (
      selectedWoreda.equipment.find((eq) => eq.id === selectedEquipmentId) ||
      selectedWoreda.equipment[0]
    );
  }, [selectedWoreda, selectedEquipmentId]);

  const handleSelectWoreda = (gid3, fallbackMeta = null) => {
    setSelectedWoredaGid3(gid3);
    setSelectedEquipmentId(null);
    if (fallbackMeta) setCustomWoredaMeta(fallbackMeta);
  };

  const handleResetDemo = () => {
    if (window.confirm('Restore all GIS demonstration facilities, equipment, requests, and maintenance issues to the original sample dataset?')) {
      resetGisDemoData();
      setConditionFilter('All');
      setZoneFilter('All');
      setSearchTerm('');
      setSelectedWoredaGid3('ETH.3.10.9_1');
      showToast('GIS demonstration dataset restored to initial sample state.');
    }
  };

  const selectedConditionMeta = selectedWoreda?.worstCondition
    ? getConditionMeta(selectedWoreda.worstCondition)
    : null;

  return (
    <div className="gis-page-wrap">
      {toast && (
        <div className="gis-toast">
          <CheckCircle2 size={15} />
          <span>{toast}</span>
        </div>
      )}

      {/* Header matching SEDMS Equipment Distribution Map + SolCare tokens */}
      <section className="gis-header-card">
        <div className="gis-header-left">
          <div className="gis-header-title-row">
            <span className="gis-header-icon">
              <MapPin size={22} />
            </span>
            <div>
              <h2 className="gis-header-title">Equipment Distribution Map</h2>
              <p className="gis-header-subtitle">
                Monitor woreda-level hospital solar equipment conditions, requests, and maintenance issues across Amhara Region (Simulated Demo Dataset).
              </p>
            </div>
          </div>
        </div>

        <div className="gis-header-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".geojson,.json"
            style={{ display: 'none' }}
            onChange={handleUploadGeoJson}
          />
          <button
            type="button"
            className="btn-export"
            onClick={() => fileInputRef.current?.click()}
            title="Load amhara_woredas.geojson polygon boundaries"
          >
            <Upload size={14} />
            <span>{boundaryGeoJson ? 'Replace GeoJSON' : 'Load Woreda GeoJSON'}</span>
          </button>
          <button
            type="button"
            className="gis-reset-btn"
            onClick={handleResetDemo}
            title="Reset demonstration dataset to defaults"
          >
            <RotateCcw size={14} />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </section>

      {/* Boundary status notice (transparent, zero fabricated polygons) */}
      {!boundaryGeoJson && (
        <div className="gis-boundary-notice">
          <Info size={16} style={{ flexShrink: 0, color: '#0369a1' }} />
          <div style={{ flex: 1 }}>
            <strong>Exact Amhara Centroids Active ({AMHARA_WOREDA_CENTROIDS.length} woredas loaded from CSV).</strong>{' '}
            The uploaded <code>amhara_woredas.qmd</code> is a QGIS metadata file with no polygon geometry, so no approximate polygons were fabricated. Place the real <code>amhara_woredas.geojson</code> in <code>frontend/public/data/</code> or click <strong>Load Woreda GeoJSON</strong> to render exact woreda boundaries immediately.
          </div>
        </div>
      )}

      {boundaryGeoJson && (
        <div className="gis-boundary-notice success">
          <Layers size={16} style={{ flexShrink: 0, color: '#065f46' }} />
          <div style={{ flex: 1 }}>
            <strong>Polygon Boundaries Active:</strong> Rendering <strong>{boundaryGeoJson.features.length}</strong> real woreda boundary polygons ({geoJsonSource === 'auto' ? 'loaded from /data/amhara_woredas.geojson' : 'loaded locally via upload'}).
          </div>
        </div>
      )}

      {geoJsonError && (
        <div className="gis-boundary-notice error">
          <AlertTriangle size={16} style={{ flexShrink: 0, color: '#b91c1c' }} />
          <span>{geoJsonError}</span>
        </div>
      )}

      {/* A. Dynamic Summary Dashboard Cards (all 8 requested KPIs + Abandoned pill) */}
      <div className="gis-kpi-grid">
        <div className="gis-kpi-card">
          <div className="gis-kpi-icon blue"><MapPin size={16} /></div>
          <div>
            <div className="gis-kpi-label">MONITORED WOREDAS</div>
            <div className="gis-kpi-val">{kpis.monitoredWoredas}</div>
          </div>
        </div>
        <div className="gis-kpi-card">
          <div className="gis-kpi-icon blue"><Building2 size={16} /></div>
          <div>
            <div className="gis-kpi-label">REGISTERED FACILITIES</div>
            <div className="gis-kpi-val">{kpis.registeredFacilities}</div>
          </div>
        </div>
        <div className="gis-kpi-card">
          <div className="gis-kpi-icon slate"><Package size={16} /></div>
          <div>
            <div className="gis-kpi-label">SOLAR EQUIPMENT</div>
            <div className="gis-kpi-val">{kpis.totalEquipment}</div>
          </div>
        </div>
        <div className="gis-kpi-card">
          <div className="gis-kpi-icon amber"><ClipboardList size={16} /></div>
          <div>
            <div className="gis-kpi-label">PENDING REQUESTS</div>
            <div className="gis-kpi-val">{kpis.pendingRequests}</div>
          </div>
        </div>
        <div className="gis-kpi-card">
          <div className="gis-kpi-icon rose"><Wrench size={16} /></div>
          <div>
            <div className="gis-kpi-label">OPEN ISSUES</div>
            <div className="gis-kpi-val">{kpis.openIssues}</div>
          </div>
        </div>
      </div>

      {/* SEDMS-style 4 Equipment Condition Pills */}
      <div className="gis-condition-pills-row">
        <button
          type="button"
          className={`gis-cond-pill functional ${conditionFilter === 'Functional' ? 'active' : ''}`}
          onClick={() => setConditionFilter(conditionFilter === 'Functional' ? 'All' : 'Functional')}
        >
          <CheckCircle2 size={16} />
          <div className="gis-cond-pill-text">
            <span>FUNCTIONAL</span>
            <strong>{kpis.functional}</strong>
          </div>
        </button>

        <button
          type="button"
          className={`gis-cond-pill partial ${conditionFilter === 'Partially Functional' ? 'active' : ''}`}
          onClick={() =>
            setConditionFilter(
              conditionFilter === 'Partially Functional' ? 'All' : 'Partially Functional'
            )
          }
        >
          <AlertTriangle size={16} />
          <div className="gis-cond-pill-text">
            <span>PARTIALLY FUNCTIONAL</span>
            <strong>{kpis.partiallyFunctional}</strong>
          </div>
        </button>

        <button
          type="button"
          className={`gis-cond-pill nonfunc ${conditionFilter === 'Non-functional' ? 'active' : ''}`}
          onClick={() =>
            setConditionFilter(conditionFilter === 'Non-functional' ? 'All' : 'Non-functional')
          }
        >
          <ShieldAlert size={16} />
          <div className="gis-cond-pill-text">
            <span>NON-FUNCTIONAL</span>
            <strong>{kpis.nonFunctional}</strong>
          </div>
        </button>

        <button
          type="button"
          className={`gis-cond-pill abandoned ${conditionFilter === 'Abandoned' ? 'active' : ''}`}
          onClick={() => setConditionFilter(conditionFilter === 'Abandoned' ? 'All' : 'Abandoned')}
        >
          <Ban size={16} />
          <div className="gis-cond-pill-text">
            <span>ABANDONED</span>
            <strong>{kpis.abandoned}</strong>
          </div>
        </button>

        {/* Filter Controls */}
        <div className="gis-filter-controls">
          <div className="search-input-box" style={{ minWidth: 190 }}>
            <Search size={14} color="#94a3b8" />
            <input
              type="text"
              placeholder="Search woreda or facility..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select
            className="table-filter-select"
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
            aria-label="Filter by zone"
          >
            <option value="All">All Amhara zones</option>
            {AMHARA_ZONES.map((z) => (
              <option key={z} value={z}>
                {z.replace(/([a-z])([A-Z])/g, '$1 $2')}
              </option>
            ))}
          </select>
          <label className="gis-centroid-toggle">
            <input
              type="checkbox"
              checked={showAllCentroids}
              onChange={(e) => setShowAllCentroids(e.target.checked)}
            />
            <span>All 129 centroids</span>
          </label>
        </div>
      </div>

      {/* B. Main Split Layout (SEDMS screenshot layout: large map left + inspector right) */}
      <div className="gis-split-layout">
        <div className="gis-map-card">
          <AmharaGisMap
            boundaryGeoJson={boundaryGeoJson}
            woredaSummaries={filteredWoredaSummaries}
            selectedWoredaGid3={selectedWoredaGid3}
            onSelectWoreda={handleSelectWoreda}
            showAllCentroids={showAllCentroids}
            fitTrigger={fitTrigger}
            onRequestFitBounds={() => setFitTrigger((t) => t + 1)}
            geoJsonVersion={geoJsonVersion}
          />
        </div>

        {/* D. Selected Woreda Information Panel */}
        <aside className="gis-inspector-card">
          {!selectedWoreda ? (
            <div className="gis-empty-inspector">
              <MapPin size={32} color="#94a3b8" />
              <h4>Select a Woreda</h4>
              <p>Click any woreda marker or polygon on the map to inspect its facilities, solar equipment, requests, and maintenance reports.</p>
            </div>
          ) : (
            <>
              <div className="gis-inspector-top">
                <span
                  className="gis-status-banner-pill"
                  style={
                    selectedConditionMeta
                      ? {
                          background: selectedConditionMeta.bg,
                          color: selectedConditionMeta.darkText,
                          border: `1px solid ${selectedConditionMeta.border}`,
                        }
                      : { background: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0' }
                  }
                >
                  {selectedConditionMeta ? selectedConditionMeta.bannerLabel : 'UNMONITORED WOREDA'}
                </span>
                <span className="gis-cluster-count-pill">
                  CLUSTER VIEW ({selectedWoreda.equipmentCount})
                </span>
              </div>

              <div className="gis-inspector-title-block">
                <h3>{selectedWoreda.woredaLabel}</h3>
                <div className="gis-inspector-loc">
                  <MapPin size={13} />
                  <span>
                    {selectedWoreda.zoneLabel} Zone · Amhara · <code>{selectedWoreda.gid3}</code>
                  </span>
                </div>
                <div className="gis-inspector-coords">
                  Centroid: {selectedWoreda.lat.toFixed(5)}°N, {selectedWoreda.lon.toFixed(5)}°E
                </div>
              </div>

              {/* Quick Woreda Summary Row */}
              <div className="gis-inspector-metrics">
                <div className="gis-mini-stat">
                  <span>Facilities</span>
                  <strong>{selectedWoreda.facilityCount}</strong>
                </div>
                <div className="gis-mini-stat">
                  <span>Equipment</span>
                  <strong>{selectedWoreda.equipmentCount}</strong>
                </div>
                <div className="gis-mini-stat">
                  <span>Pending Req</span>
                  <strong style={{ color: selectedWoreda.pendingRequestsCount ? '#b45309' : undefined }}>
                    {selectedWoreda.pendingRequestsCount}
                  </strong>
                </div>
                <div className="gis-mini-stat">
                  <span>Open Issues</span>
                  <strong style={{ color: selectedWoreda.openIssuesCount ? '#be123c' : undefined }}>
                    {selectedWoreda.openIssuesCount}
                  </strong>
                </div>
              </div>

              {/* Equipment Condition Breakdown */}
              <div className="gis-inspector-section">
                <div className="gis-section-label">EQUIPMENT CONDITION BREAKDOWN</div>
                <div className="gis-cond-bar">
                  {EQUIPMENT_CONDITIONS.map((cond) => {
                    const count = selectedWoreda.conditionCounts[cond] || 0;
                    const pct = selectedWoreda.equipmentCount
                      ? (count / selectedWoreda.equipmentCount) * 100
                      : 0;
                    if (pct <= 0) return null;
                    return (
                      <div
                        key={cond}
                        title={`${cond}: ${count}`}
                        style={{
                          width: `${pct}%`,
                          background: getConditionMeta(cond).color,
                          height: '100%',
                        }}
                      />
                    );
                  })}
                </div>
                <div className="gis-cond-breakdown-list">
                  {EQUIPMENT_CONDITIONS.map((cond) => (
                    <span key={cond} className="gis-cond-mini">
                      <span
                        className="gis-dot"
                        style={{ background: getConditionMeta(cond).color }}
                      />
                      <span>{cond}:</span>
                      <strong>{selectedWoreda.conditionCounts[cond] || 0}</strong>
                    </span>
                  ))}
                </div>
              </div>

              {/* Request Status Breakdown */}
              <div className="gis-inspector-section">
                <div className="gis-section-label">REQUEST STATUS BREAKDOWN</div>
                <div className="gis-status-pill-row">
                  {WORKFLOW_STATUSES.map((st) => {
                    const meta = WORKFLOW_STATUS_META[st];
                    return (
                      <span
                        key={st}
                        className="gis-wf-count-pill"
                        style={{
                          background: meta.bg,
                          color: meta.color,
                          border: `1px solid ${meta.border}`,
                        }}
                      >
                        {st}: <strong>{selectedWoreda.requestStatusCounts[st] || 0}</strong>
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* SEDMS-style Systems List inside this woreda centroid */}
              <div className="gis-inspector-section">
                <div className="gis-section-label">
                  SYSTEMS & FACILITIES IN THIS WOREDA ({selectedWoreda.equipmentCount})
                </div>
                {selectedWoreda.equipment.length === 0 ? (
                  <div className="gis-empty-small">
                    No registered demo facilities or solar equipment records in this woreda yet.
                  </div>
                ) : (
                  <>
                    <div className="gis-systems-list">
                      {selectedWoreda.equipment.map((eq) => {
                        const fac = facilityById.get(eq.facilityId);
                        const meta = getConditionMeta(eq.condition);
                        const isActive = activeEquipmentDetail?.id === eq.id;
                        return (
                          <button
                            key={eq.id}
                            type="button"
                            className={`gis-system-row ${isActive ? 'active' : ''}`}
                            onClick={() => setSelectedEquipmentId(eq.id)}
                          >
                            <div className="gis-system-row-left">
                              <div className="gis-system-name">{eq.name}</div>
                              <div className="gis-system-sub">
                                {fac?.name || eq.facilityId} · {eq.category}
                              </div>
                            </div>
                            <span
                              className="gis-system-dot"
                              style={{ background: meta.color }}
                              title={eq.condition}
                            />
                          </button>
                        );
                      })}
                    </div>

                    {/* Selected Equipment Detail + Direct Condition Control */}
                    {activeEquipmentDetail && (
                      <div className="gis-eq-detail-box">
                        <div className="gis-eq-detail-header">
                          <div>
                            <div className="gis-eq-detail-cat">{activeEquipmentDetail.category}</div>
                            <div className="gis-eq-detail-name">{activeEquipmentDetail.name}</div>
                          </div>
                          <span className="gis-eq-detail-id">{activeEquipmentDetail.id}</span>
                        </div>
                        <div className="gis-eq-detail-grid">
                          <div>
                            <span>Facility</span>
                            <strong>{facilityById.get(activeEquipmentDetail.facilityId)?.name}</strong>
                          </div>
                          <div>
                            <span>Quantity / Model</span>
                            <strong>{activeEquipmentDetail.quantity} · {activeEquipmentDetail.model}</strong>
                          </div>
                          <div>
                            <span>Last Inspected</span>
                            <strong>{activeEquipmentDetail.lastInspected}</strong>
                          </div>
                          <div>
                            <span>Supplier</span>
                            <strong>{activeEquipmentDetail.supplier}</strong>
                          </div>
                        </div>
                        <div className="gis-eq-condition-control">
                          <label htmlFor="admin-eq-cond-select">Update Equipment Condition</label>
                          <select
                            id="admin-eq-cond-select"
                            className="form-input"
                            value={activeEquipmentDetail.condition}
                            onChange={(e) => {
                              updateEquipmentCondition(activeEquipmentDetail.id, e.target.value);
                              showToast(`Updated ${activeEquipmentDetail.name} condition to ${e.target.value}`);
                            }}
                          >
                            {EQUIPMENT_CONDITIONS.map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Equipment Requests in this woreda */}
              <div className="gis-inspector-section">
                <div className="gis-section-label">
                  SUBMITTED EQUIPMENT REQUESTS ({selectedWoreda.requests.length})
                </div>
                {selectedWoreda.requests.length === 0 ? (
                  <div className="gis-empty-small">No equipment requests for this woreda.</div>
                ) : (
                  <div className="gis-records-stack">
                    {selectedWoreda.requests.map((req) => {
                      const fac = facilityById.get(req.facilityId);
                      const pMeta = PRIORITY_META[req.priority] || PRIORITY_META.Medium;
                      return (
                        <div key={req.id} className="gis-record-card">
                          <div className="gis-record-head">
                            <span className="gis-record-id">{req.id}</span>
                            <span className="gis-prio-pill" style={{ background: pMeta.bg, color: pMeta.color }}>
                              {req.priority}
                            </span>
                          </div>
                          <div className="gis-record-title">
                            {req.quantity}× {req.equipmentName}
                          </div>
                          <div className="gis-record-sub">
                            {fac?.name} · {req.category}
                          </div>
                          <div className="gis-record-desc">{req.reason}</div>
                          <div className="gis-record-footer">
                            <span style={{ fontSize: 11, color: '#64748b' }}>{req.submittedDate}</span>
                            <select
                              className="gis-inline-status-select"
                              value={req.status}
                              onChange={(e) => {
                                updateGisRequestStatus(req.id, e.target.value);
                                showToast(`Request ${req.id} moved to ${e.target.value}`);
                              }}
                              aria-label={`Status for request ${req.id}`}
                            >
                              {WORKFLOW_STATUSES.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Maintenance Issues in this woreda */}
              <div className="gis-inspector-section">
                <div className="gis-section-label">
                  MAINTENANCE ISSUE REPORTS ({selectedWoreda.issues.length})
                </div>
                {selectedWoreda.issues.length === 0 ? (
                  <div className="gis-empty-small">No maintenance issues reported for this woreda.</div>
                ) : (
                  <div className="gis-records-stack">
                    {selectedWoreda.issues.map((iss) => {
                      const fac = facilityById.get(iss.facilityId);
                      const cMeta = getConditionMeta(iss.equipmentCondition);
                      const linkedEq = gisEquipment.find((e) => e.id === iss.equipmentId);
                      const liveCond = linkedEq?.condition || iss.equipmentCondition;
                      const liveMeta = getConditionMeta(liveCond);
                      return (
                        <div key={iss.id} className="gis-record-card issue">
                          <div className="gis-record-head">
                            <span className="gis-record-id">{iss.id}</span>
                            <span
                              className="gis-cond-tag"
                              style={{
                                background: liveMeta.bg,
                                color: liveMeta.darkText,
                                border: `1px solid ${liveMeta.border}`,
                              }}
                            >
                              {liveCond}
                            </span>
                          </div>
                          <div className="gis-record-title">{iss.equipmentName}</div>
                          <div className="gis-record-sub">
                            {fac?.name} · {iss.issueCategory} · {iss.reportedDate}
                          </div>
                          <div className="gis-record-desc">{iss.description}</div>
                          <div className="gis-record-footer">
                            <span style={{ fontSize: 10, color: '#64748b' }}>
                              Reported as: <strong style={{ color: cMeta.darkText }}>{iss.equipmentCondition}</strong>
                            </span>
                            <select
                              className="gis-inline-status-select"
                              value={iss.issueStatus}
                              onChange={(e) => {
                                updateGisIssueStatus(iss.id, e.target.value);
                                showToast(`Issue ${iss.id} workflow status set to ${e.target.value}`);
                              }}
                              aria-label={`Maintenance status for issue ${iss.id}`}
                            >
                              {WORKFLOW_STATUSES.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Bottom Operational Register Tables */}
      <section className="content-table-card" style={{ marginTop: 20 }}>
        <div className="table-card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="gis-register-tabs">
            <button
              type="button"
              className={`gis-tab-btn ${activeRegisterTab === 'requests' ? 'active' : ''}`}
              onClick={() => setActiveRegisterTab('requests')}
            >
              Equipment Requests ({gisRequests.length})
            </button>
            <button
              type="button"
              className={`gis-tab-btn ${activeRegisterTab === 'issues' ? 'active' : ''}`}
              onClick={() => setActiveRegisterTab('issues')}
            >
              Maintenance Issues ({gisIssues.length})
            </button>
            <button
              type="button"
              className={`gis-tab-btn ${activeRegisterTab === 'equipment' ? 'active' : ''}`}
              onClick={() => setActiveRegisterTab('equipment')}
            >
              Solar Equipment Inventory ({gisEquipment.length})
            </button>
          </div>
          <span style={{ fontSize: 12, color: '#64748b' }}>
            Click any row to locate its woreda on the map
          </span>
        </div>

        <div className="portal-table-container">
          {activeRegisterTab === 'requests' && (
            <table className="portal-data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>FACILITY / WOREDA</th>
                  <th>EQUIPMENT REQUESTED</th>
                  <th>QTY</th>
                  <th>PRIORITY</th>
                  <th>SUBMITTED</th>
                  <th>WORKFLOW STATUS</th>
                </tr>
              </thead>
              <tbody>
                {gisRequests.map((req) => {
                  const fac = facilityById.get(req.facilityId);
                  const pMeta = PRIORITY_META[req.priority] || PRIORITY_META.Medium;
                  return (
                    <tr
                      key={req.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleSelectWoreda(req.woredaGid3)}
                    >
                      <td><code style={{ fontWeight: 700, color: 'var(--brand-primary)' }}>{req.id}</code></td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>{fac?.name}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{fac?.woredaLabel}, {fac?.zoneLabel}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{req.equipmentName}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{req.category}</div>
                      </td>
                      <td style={{ fontWeight: 700 }}>{req.quantity}</td>
                      <td>
                        <span className="gis-prio-pill" style={{ background: pMeta.bg, color: pMeta.color }}>
                          {req.priority}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: '#64748b' }}>{req.submittedDate}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <select
                          className="gis-inline-status-select"
                          value={req.status}
                          onChange={(e) => {
                            updateGisRequestStatus(req.id, e.target.value);
                            showToast(`Request ${req.id} updated to ${e.target.value}`);
                          }}
                        >
                          {WORKFLOW_STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {activeRegisterTab === 'issues' && (
            <table className="portal-data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>FACILITY / WOREDA</th>
                  <th>EQUIPMENT & ISSUE</th>
                  <th>CURRENT CONDITION</th>
                  <th>PRIORITY</th>
                  <th>REPORTED</th>
                  <th>ISSUE WORKFLOW</th>
                </tr>
              </thead>
              <tbody>
                {gisIssues.map((iss) => {
                  const fac = facilityById.get(iss.facilityId);
                  const linkedEq = gisEquipment.find((e) => e.id === iss.equipmentId);
                  const liveCond = linkedEq?.condition || iss.equipmentCondition;
                  const cMeta = getConditionMeta(liveCond);
                  const pMeta = PRIORITY_META[iss.priority] || PRIORITY_META.High;
                  return (
                    <tr
                      key={iss.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleSelectWoreda(iss.woredaGid3)}
                    >
                      <td><code style={{ fontWeight: 700, color: '#e11d48' }}>{iss.id}</code></td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>{fac?.name}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{fac?.woredaLabel}, {fac?.zoneLabel}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{iss.equipmentName}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{iss.issueCategory}</div>
                      </td>
                      <td>
                        <span
                          className="gis-cond-tag"
                          style={{
                            background: cMeta.bg,
                            color: cMeta.darkText,
                            border: `1px solid ${cMeta.border}`,
                          }}
                        >
                          {liveCond}
                        </span>
                      </td>
                      <td>
                        <span className="gis-prio-pill" style={{ background: pMeta.bg, color: pMeta.color }}>
                          {iss.priority}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: '#64748b' }}>{iss.reportedDate}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <select
                          className="gis-inline-status-select"
                          value={iss.issueStatus}
                          onChange={(e) => {
                            updateGisIssueStatus(iss.id, e.target.value);
                            showToast(`Issue ${iss.id} updated to ${e.target.value}`);
                          }}
                        >
                          {WORKFLOW_STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {activeRegisterTab === 'equipment' && (
            <table className="portal-data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>FACILITY / WOREDA</th>
                  <th>EQUIPMENT NAME</th>
                  <th>CATEGORY</th>
                  <th>QTY</th>
                  <th>LAST INSPECTED</th>
                  <th>CONDITION</th>
                </tr>
              </thead>
              <tbody>
                {gisEquipment.map((eq) => {
                  const fac = facilityById.get(eq.facilityId);
                  return (
                    <tr
                      key={eq.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        handleSelectWoreda(eq.woredaGid3);
                        setSelectedEquipmentId(eq.id);
                      }}
                    >
                      <td><code style={{ fontWeight: 700, color: '#334155' }}>{eq.id}</code></td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>{fac?.name}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{fac?.woredaLabel}, {fac?.zoneLabel}</div>
                      </td>
                      <td style={{ fontWeight: 600, fontSize: 13 }}>{eq.name}</td>
                      <td style={{ fontSize: 12, color: '#475569' }}>{eq.category}</td>
                      <td style={{ fontWeight: 700 }}>{eq.quantity}</td>
                      <td style={{ fontSize: 12, color: '#64748b' }}>{eq.lastInspected}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <select
                          className="gis-inline-status-select"
                          value={eq.condition}
                          onChange={(e) => {
                            updateEquipmentCondition(eq.id, e.target.value);
                            showToast(`Condition updated for ${eq.name} → ${e.target.value}`);
                          }}
                        >
                          {EQUIPMENT_CONDITIONS.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
