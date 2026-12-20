import React, { useState } from 'react';
import FacilityHeader from './FacilityHeader';
import { Search, Eye, Edit2, Trash2 } from 'lucide-react';
import { useSolcare } from '../../context/SolcareContext';
import {
  WORKFLOW_STATUS_META,
  PRIORITY_META,
  getConditionMeta,
} from '../../data/gisDemoData';

export default function MyRequests({ onSelectRequest, onEditRequest }) {
  const {
    demands,
    deleteDemand,
    activeFacility,
    gisEquipment,
    gisRequests,
    gisIssues,
  } = useSolcare();
  const [sectionTab, setSectionTab] = useState('equipment-requests');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');

  const myEquipmentRequests = gisRequests.filter((r) => r.facilityId === activeFacility?.id);
  const myMaintenanceIssues = gisIssues.filter((i) => i.facilityId === activeFacility?.id);
  const myEquipment = gisEquipment.filter((e) => e.facilityId === activeFacility?.id);

  // Filter demands for this facility (or display all facility requests)
  const filteredRequests = demands.filter((req) => {
    const matchesSearch =
      (req.id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (req.facility || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (req.summary || req.requirement || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || req.status === statusFilter;
    return matchesSearch && matchesStatus;
  }).sort((a, b) => {
    if (sortBy === 'newest') {
      const tA = a.createdAt || new Date(a.submittedDate || a.date || 0).getTime();
      const tB = b.createdAt || new Date(b.submittedDate || b.date || 0).getTime();
      if (tB !== tA) return tB - tA;
      // Tiebreak: newer items are prepended (lower index = newer)
      return demands.indexOf(a) - demands.indexOf(b);
    }
    if (sortBy === 'oldest') {
      const tA = a.createdAt || new Date(a.submittedDate || a.date || 0).getTime();
      const tB = b.createdAt || new Date(b.submittedDate || b.date || 0).getTime();
      if (tA !== tB) return tA - tB;
      return demands.indexOf(b) - demands.indexOf(a);
    }
    if (sortBy === 'facility') return (a.facility || '').localeCompare(b.facility || '');
    return 0;
  });

  const handleDelete = (e, id) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete request ${id}?`)) {
      deleteDemand(id);
    }
  };

  return (
    <>
      <FacilityHeader />

      <section className="portal-panel-card" style={{ marginTop: 20 }}>
        <div className="panel-sub-label">MY REQUESTS · {activeFacility?.slotLabel?.toUpperCase()}</div>
        <h2 className="panel-main-title">Submitted requests &amp; issues</h2>
        <p className="panel-description">
          Live status updates from Administrator GIS Monitoring for <strong>{activeFacility?.name}</strong>, alongside full facility solar demand submissions.
        </p>

        {/* Section Tabs */}
        <div className="gis-register-tabs" style={{ marginTop: 14, marginBottom: 18 }}>
          <button
            type="button"
            className={`gis-tab-btn ${sectionTab === 'equipment-requests' ? 'active' : ''}`}
            onClick={() => setSectionTab('equipment-requests')}
          >
            Equipment Requests ({myEquipmentRequests.length})
          </button>
          <button
            type="button"
            className={`gis-tab-btn ${sectionTab === 'issues' ? 'active' : ''}`}
            onClick={() => setSectionTab('issues')}
          >
            Maintenance Issues ({myMaintenanceIssues.length})
          </button>
          <button
            type="button"
            className={`gis-tab-btn ${sectionTab === 'demands' ? 'active' : ''}`}
            onClick={() => setSectionTab('demands')}
          >
            Solar Demands ({demands.length})
          </button>
        </div>

        {sectionTab === 'equipment-requests' && (
          <div className="portal-table-container">
            <table className="portal-data-table">
              <thead>
                <tr>
                  <th>REQUEST ID</th>
                  <th>EQUIPMENT &amp; CATEGORY</th>
                  <th>QTY</th>
                  <th>PRIORITY</th>
                  <th>SUBMITTED</th>
                  <th>STATUS</th>
                  <th>LAST UPDATED</th>
                </tr>
              </thead>
              <tbody>
                {myEquipmentRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '28px 16px', color: '#64748b' }}>
                      No solar equipment requests submitted for {activeFacility?.name} yet.
                    </td>
                  </tr>
                ) : (
                  myEquipmentRequests.map((req) => {
                    const stMeta = WORKFLOW_STATUS_META[req.status] || WORKFLOW_STATUS_META.Pending;
                    const pMeta = PRIORITY_META[req.priority] || PRIORITY_META.Medium;
                    return (
                      <tr key={req.id}>
                        <td><code style={{ fontWeight: 700, color: 'var(--brand-primary)' }}>{req.id}</code></td>
                        <td>
                          <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>{req.equipmentName}</div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>{req.category} — {req.reason}</div>
                        </td>
                        <td style={{ fontWeight: 700 }}>{req.quantity}</td>
                        <td>
                          <span className="gis-prio-pill" style={{ background: pMeta.bg, color: pMeta.color }}>
                            {req.priority}
                          </span>
                        </td>
                        <td style={{ fontSize: 12, color: '#64748b' }}>{req.submittedDate}</td>
                        <td>
                          <span
                            className="gis-wf-count-pill"
                            style={{ background: stMeta.bg, color: stMeta.color, border: `1px solid ${stMeta.border}` }}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td style={{ fontSize: 12, color: '#64748b' }}>{req.updatedDate}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {sectionTab === 'issues' && (
          <div className="portal-table-container">
            <table className="portal-data-table">
              <thead>
                <tr>
                  <th>ISSUE ID</th>
                  <th>EQUIPMENT &amp; CATEGORY</th>
                  <th>EQUIPMENT CONDITION</th>
                  <th>PRIORITY</th>
                  <th>REPORTED</th>
                  <th>TICKET STATUS</th>
                </tr>
              </thead>
              <tbody>
                {myMaintenanceIssues.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '28px 16px', color: '#64748b' }}>
                      No maintenance issues reported by {activeFacility?.name} yet.
                    </td>
                  </tr>
                ) : (
                  myMaintenanceIssues.map((iss) => {
                    const stMeta = WORKFLOW_STATUS_META[iss.issueStatus] || WORKFLOW_STATUS_META.Pending;
                    const linkedEq = myEquipment.find((e) => e.id === iss.equipmentId);
                    const liveCond = linkedEq?.condition || iss.equipmentCondition;
                    const cMeta = getConditionMeta(liveCond);
                    const pMeta = PRIORITY_META[iss.priority] || PRIORITY_META.High;
                    return (
                      <tr key={iss.id}>
                        <td><code style={{ fontWeight: 700, color: '#e11d48' }}>{iss.id}</code></td>
                        <td>
                          <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>{iss.equipmentName}</div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>{iss.issueCategory} — {iss.description}</div>
                        </td>
                        <td>
                          <span
                            className="gis-cond-tag"
                            style={{ background: cMeta.bg, color: cMeta.darkText, border: `1px solid ${cMeta.border}` }}
                          >
                            <span className="gis-dot" style={{ background: cMeta.color }} />
                            {liveCond}
                          </span>
                        </td>
                        <td>
                          <span className="gis-prio-pill" style={{ background: pMeta.bg, color: pMeta.color }}>
                            {iss.priority}
                          </span>
                        </td>
                        <td style={{ fontSize: 12, color: '#64748b' }}>{iss.reportedDate}</td>
                        <td>
                          <span
                            className="gis-wf-count-pill"
                            style={{ background: stMeta.bg, color: stMeta.color, border: `1px solid ${stMeta.border}` }}
                          >
                            {iss.issueStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {sectionTab === 'demands' && (
          <>
            {/* Search, Filter, Sort Controls */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginTop: 4, marginBottom: 16 }}>
          <div className="search-input-box" style={{ flex: '1 1 240px' }}>
            <Search size={14} color="#94a3b8" />
            <input
              type="text"
              placeholder="Search by Request ID, equipment summary..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="table-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="All">All statuses</option>
            <option value="Under Verification">Under Verification</option>
            <option value="Technically Assessed">Technically Assessed</option>
            <option value="Released to Supplier">Released to Supplier</option>
            <option value="Supplier Accepted">Supplier Accepted</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Returned">Returned</option>
          </select>

          <select
            className="table-filter-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort requests"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="facility">Sort: Facility Name</option>
          </select>
        </div>

        <div className="portal-table-container">
          <table className="portal-data-table">
            <thead>
              <tr>
                <th>REQUEST ID</th>
                <th>REQUIREMENT SUMMARY</th>
                <th>SUBMITTED DATE</th>
                <th>STATUS</th>
                <th>SUPPLY STAGE</th>
                <th>LAST UPDATED</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px 16px', color: '#64748b' }}>
                    No matching demand requests found.
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => (
                  <tr key={req.id}>
                    <td className="facility-cell">
                      <span className="code" style={{ fontWeight: 700, color: 'var(--brand-primary, #00a884)' }}>
                        {req.id}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--text-dark)' }}>
                      {req.summary || req.requirement}
                    </td>
                    <td>{req.submittedDate || req.date}</td>
                    <td>
                      <span className={`badge-status ${req.statusClass || 'progress'}`}>
                        {req.status}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: 12, fontWeight: 500, color: '#334155' }}>
                        {req.supplyStage || 'Pending Review'}
                      </span>
                    </td>
                    <td>{req.lastUpdated || req.updatedDate}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <button
                          type="button"
                          className="table-action-btn"
                          title="View Details"
                          onClick={() => onSelectRequest && onSelectRequest(req)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="table-action-btn"
                          title="Edit Request"
                          onClick={() => (onEditRequest ? onEditRequest(req) : onSelectRequest && onSelectRequest(req))}
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="table-action-btn"
                          title="Delete Request"
                          style={{ color: '#ef4444' }}
                          onClick={(e) => handleDelete(e, req.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

            <div className="table-card-footer" style={{ marginTop: 14 }}>
              <span>Showing {filteredRequests.length} of {demands.length} total facility requests</span>
              <span>Persistent in browser localStorage</span>
            </div>
          </>
        )}
      </section>
    </>
  );
}
