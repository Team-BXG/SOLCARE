import FacilityHeader from './FacilityHeader';
import { useSolcare } from '../../context/SolcareContext';
import { getConditionMeta, getWorstCondition, WORKFLOW_STATUS_META } from '../../data/gisDemoData';
import { PlusCircle, Wrench, Package } from 'lucide-react';

export default function FacilityDashboard({
  stats = [],
  activities = [],
  onNavigate,
}) {
  const { activeFacility, gisEquipment, gisRequests, gisIssues } = useSolcare();

  const myEquipment = gisEquipment.filter((eq) => eq.facilityId === activeFacility?.id);
  const myRequests = gisRequests.filter((r) => r.facilityId === activeFacility?.id);
  const myIssues = gisIssues.filter((i) => i.facilityId === activeFacility?.id);
  const worstCond = getWorstCondition(myEquipment) || 'Functional';
  const worstMeta = getConditionMeta(worstCond);
  const openIssuesCount = myIssues.filter((i) => i.issueStatus !== 'Resolved').length;
  const pendingReqCount = myRequests.filter((r) => r.status === 'Pending').length;

  return (
    <>
      <FacilityHeader />

      {/* Split Two-Column Grid */}
      <div className="portal-two-col-layout" style={{ marginTop: 20 }}>
        {/* Left White Panel */}
        <section className="portal-panel-card">
          <div className="panel-sub-label">MY DASHBOARD · {activeFacility?.slotLabel?.toUpperCase()}</div>
          <h2 className="panel-main-title">Solar equipment &amp; demand at a glance</h2>
          <p className="panel-description">
            Overview of registered solar assets, equipment requests, maintenance issues, and active workflow progress for <strong>{activeFacility?.name}</strong>.
          </p>

          {/* Horizontal Stats Row */}
          <div className="horizontal-stats-row">
            {stats.map((stat) => (
              <div key={stat.label} className="horizontal-stat-box">
                <div className="label">{stat.label}</div>
                <div className="value">{stat.value}</div>
                <div className="sub">{stat.sub}</div>
              </div>
            ))}
          </div>

          {/* Quick Actions */}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6, marginBottom: 18 }}>
            <button
              type="button"
              className="btn-primary"
              onClick={() => onNavigate && onNavigate('request-equipment')}
            >
              <PlusCircle size={15} />
              <span>New Equipment Request</span>
            </button>
            <button
              type="button"
              className="gis-report-btn"
              onClick={() => onNavigate && onNavigate('report-issue')}
            >
              <Wrench size={15} />
              <span>Report Equipment Issue</span>
            </button>
            <button
              type="button"
              className="btn-export"
              onClick={() => onNavigate && onNavigate('equipment')}
            >
              <Package size={15} />
              <span>View Equipment</span>
            </button>
          </div>

          {/* Recent Activity */}
          <h3 className="section-heading-sm">Recent facility activity</h3>
          <div className="timeline-list">
            {activities.map((item, idx) => (
              <div key={idx + item.title} className="timeline-item">
                <div className="timeline-date">{item.date}</div>
                <div className="timeline-content">
                  <div className="title">{item.title}</div>
                  <div className="desc">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right Dark Card — Live Woreda & Equipment Status */}
        <section className="dark-hero-card">
          <div className="milestone-tag">WOREDA GIS STATUS</div>
          <h2 className="hero-heading">{worstCond}</h2>
          <p className="hero-desc">
            Your facility&apos;s map indicator in <strong>{activeFacility?.woredaLabel} Woreda</strong> reflects the highest-severity equipment condition recorded below.
          </p>

          <div className="dark-card-details">
            <div className="dark-detail-row">
              <span className="detail-label">Facility ID</span>
              <span className="detail-value">{activeFacility?.id}</span>
            </div>
            <div className="dark-detail-row">
              <span className="detail-label">Woreda / Zone</span>
              <span className="detail-value">{activeFacility?.woredaLabel}, {activeFacility?.zoneLabel}</span>
            </div>
            <div className="dark-detail-row">
              <span className="detail-label">Tracked Assets</span>
              <span className="detail-value">{myEquipment.length} solar records</span>
            </div>
            <div className="dark-detail-row">
              <span className="detail-label">Map Indicator</span>
              <span className="detail-value" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: worstMeta.color }}>
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: worstMeta.color, display: 'inline-block' }} />
                {worstCond}
              </span>
            </div>
            <div className="dark-detail-row">
              <span className="detail-label">Pending Requests</span>
              <span className="detail-value">{pendingReqCount} awaiting admin review</span>
            </div>
            <div className="dark-detail-row">
              <span className="detail-label">Open Maintenance</span>
              <span className="detail-value highlight">{openIssuesCount} active ticket{openIssuesCount === 1 ? '' : 's'}</span>
            </div>
          </div>

          {myRequests[0] && (
            <div style={{ marginTop: 14, padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ color: '#94a3b8', fontWeight: 700, fontSize: 10 }}>LATEST REQUEST</span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 10,
                    background: (WORKFLOW_STATUS_META[myRequests[0].status] || WORKFLOW_STATUS_META.Pending).bg,
                    color: (WORKFLOW_STATUS_META[myRequests[0].status] || WORKFLOW_STATUS_META.Pending).color,
                  }}
                >
                  {myRequests[0].status}
                </span>
              </div>
              <div style={{ color: '#f8fafc', fontWeight: 600 }}>{myRequests[0].equipmentName}</div>
            </div>
          )}

          <div style={{ marginTop: 20 }}>
            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%', justifyContent: 'center' }}
              onClick={() => onNavigate && onNavigate('equipment')}
            >
              Manage Equipment &amp; History
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
