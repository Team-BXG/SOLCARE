import FacilityHeader from './FacilityHeader';
import { useSolcare } from '../../context/SolcareContext';
import {
  getConditionMeta,
  WORKFLOW_STATUS_META,
  PRIORITY_META,
} from '../../data/gisDemoData';
import {
  Package,
  AlertTriangle,
  PlusCircle,
  Wrench,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';

export default function FacilityEquipment({ onNavigate }) {
  const { activeFacility, gisEquipment, gisRequests, gisIssues } = useSolcare();

  if (!activeFacility) return null;

  const myEquipment = gisEquipment.filter((eq) => eq.facilityId === activeFacility.id);
  const myRequests = gisRequests.filter((r) => r.facilityId === activeFacility.id);
  const myIssues = gisIssues.filter((i) => i.facilityId === activeFacility.id);

  const condCounts = {
    Functional: myEquipment.filter((e) => e.condition === 'Functional').length,
    'Partially Functional': myEquipment.filter((e) => e.condition === 'Partially Functional').length,
    'Non-functional': myEquipment.filter((e) => e.condition === 'Non-functional').length,
    Abandoned: myEquipment.filter((e) => e.condition === 'Abandoned').length,
  };

  return (
    <>
      <FacilityHeader />

      {/* Action Bar */}
      <div className="gis-fac-actions-row">
        <div className="gis-fac-summary-chips">
          <span className="gis-fac-chip">
            <Package size={13} /> {myEquipment.length} equipment
          </span>
          <span className="gis-fac-chip green">
            <CheckCircle2 size={13} /> {condCounts.Functional} Functional
          </span>
          <span className="gis-fac-chip yellow">
            <AlertTriangle size={13} /> {condCounts['Partially Functional']} Partial
          </span>
          <span className="gis-fac-chip rose">
            {condCounts['Non-functional']} Non-functional
          </span>
          {condCounts.Abandoned > 0 && (
            <span className="gis-fac-chip orange">
              {condCounts.Abandoned} Abandoned
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => onNavigate('request-equipment')}
          >
            <PlusCircle size={15} />
            <span>Request Equipment</span>
          </button>
          <button
            type="button"
            className="gis-report-btn"
            onClick={() => onNavigate('report-issue')}
          >
            <Wrench size={15} />
            <span>Report Issue</span>
          </button>
        </div>
      </div>

      {/* Equipment Records Table */}
      <section className="portal-panel-card" style={{ marginTop: 18 }}>
        <div className="panel-sub-label">SOLAR ASSET REGISTER (DEMO)</div>
        <h2 className="panel-main-title">Solar equipment records</h2>
        <p className="panel-description">
          Live condition of solar equipment registered under <strong>{activeFacility.name}</strong> ({activeFacility.woredaLabel}, {activeFacility.zoneLabel}).
        </p>

        <div className="portal-table-container" style={{ marginTop: 14 }}>
          <table className="portal-data-table">
            <thead>
              <tr>
                <th>EQUIPMENT ID</th>
                <th>NAME & MODEL</th>
                <th>CATEGORY</th>
                <th>QTY</th>
                <th>LAST INSPECTED</th>
                <th>CONDITION</th>
              </tr>
            </thead>
            <tbody>
              {myEquipment.map((eq) => {
                const cMeta = getConditionMeta(eq.condition);
                return (
                  <tr key={eq.id}>
                    <td><code style={{ fontWeight: 700, color: '#334155' }}>{eq.id}</code></td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>{eq.name}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{eq.model}</div>
                    </td>
                    <td style={{ fontSize: 12, color: '#475569' }}>{eq.category}</td>
                    <td style={{ fontWeight: 700 }}>{eq.quantity}</td>
                    <td style={{ fontSize: 12, color: '#64748b' }}>{eq.lastInspected}</td>
                    <td>
                      <span
                        className="gis-cond-tag"
                        style={{
                          background: cMeta.bg,
                          color: cMeta.darkText,
                          border: `1px solid ${cMeta.border}`,
                        }}
                      >
                        <span className="gis-dot" style={{ background: cMeta.color }} />
                        {eq.condition}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Split History: Equipment Requests & Maintenance Issues */}
      <div className="portal-two-col-layout" style={{ marginTop: 20 }}>
        <section className="portal-panel-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div>
              <div className="panel-sub-label">EQUIPMENT REQUESTS</div>
              <h3 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
                Request history ({myRequests.length})
              </h3>
            </div>
            <ClipboardList size={18} color="#155dfc" />
          </div>

          {myRequests.length === 0 ? (
            <div className="gis-empty-small">No equipment requests submitted by this facility yet.</div>
          ) : (
            <div className="gis-records-stack">
              {myRequests.map((req) => {
                const stMeta = WORKFLOW_STATUS_META[req.status] || WORKFLOW_STATUS_META.Pending;
                const pMeta = PRIORITY_META[req.priority] || PRIORITY_META.Medium;
                return (
                  <div key={req.id} className="gis-record-card">
                    <div className="gis-record-head">
                      <span className="gis-record-id">{req.id}</span>
                      <span
                        className="gis-wf-count-pill"
                        style={{ background: stMeta.bg, color: stMeta.color, border: `1px solid ${stMeta.border}` }}
                      >
                        {req.status}
                      </span>
                    </div>
                    <div className="gis-record-title">{req.quantity}× {req.equipmentName}</div>
                    <div className="gis-record-sub">{req.category} · Submitted {req.submittedDate}</div>
                    <div className="gis-record-desc">{req.reason}</div>
                    <div className="gis-record-footer">
                      <span className="gis-prio-pill" style={{ background: pMeta.bg, color: pMeta.color }}>
                        {req.priority} priority
                      </span>
                      <span style={{ fontSize: 11, color: '#64748b' }}>Updated {req.updatedDate}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="portal-panel-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div>
              <div className="panel-sub-label">MAINTENANCE LOG</div>
              <h3 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
                Reported issues ({myIssues.length})
              </h3>
            </div>
            <Wrench size={18} color="#e11d48" />
          </div>

          {myIssues.length === 0 ? (
            <div className="gis-empty-small">No equipment issues reported by this facility yet.</div>
          ) : (
            <div className="gis-records-stack">
              {myIssues.map((iss) => {
                const stMeta = WORKFLOW_STATUS_META[iss.issueStatus] || WORKFLOW_STATUS_META.Pending;
                const linkedEq = myEquipment.find((e) => e.id === iss.equipmentId);
                const liveCond = linkedEq?.condition || iss.equipmentCondition;
                const cMeta = getConditionMeta(liveCond);
                return (
                  <div key={iss.id} className="gis-record-card issue">
                    <div className="gis-record-head">
                      <span className="gis-record-id">{iss.id}</span>
                      <span
                        className="gis-wf-count-pill"
                        style={{ background: stMeta.bg, color: stMeta.color, border: `1px solid ${stMeta.border}` }}
                      >
                        Ticket: {iss.issueStatus}
                      </span>
                    </div>
                    <div className="gis-record-title">{iss.equipmentName}</div>
                    <div className="gis-record-sub">{iss.issueCategory} · Reported {iss.reportedDate}</div>
                    <div className="gis-record-desc">{iss.description}</div>
                    <div className="gis-record-footer">
                      <span
                        className="gis-cond-tag"
                        style={{ background: cMeta.bg, color: cMeta.darkText, border: `1px solid ${cMeta.border}` }}
                      >
                        <span className="gis-dot" style={{ background: cMeta.color }} />
                        {liveCond}
                      </span>
                      <span style={{ fontSize: 11, color: '#64748b' }}>Updated {iss.updatedDate}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
