import { useState } from 'react';
import FacilityHeader from './FacilityHeader';
import { useSolcare } from '../../context/SolcareContext';
import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CONDITIONS,
  ISSUE_CATEGORIES,
  PRIORITY_LEVELS,
  WORKFLOW_STATUS_META,
  getConditionMeta,
} from '../../data/gisDemoData';
import { AlertCircle, CheckCircle2, Lock, Wrench } from 'lucide-react';

export default function FacilityReportIssue({ onNavigate }) {
  const { activeFacility, gisEquipment, gisIssues, submitIssueReport } = useSolcare();

  const myEquipment = gisEquipment.filter((eq) => eq.facilityId === activeFacility?.id);
  const myIssues = gisIssues.filter((i) => i.facilityId === activeFacility?.id);

  const [selectedEqId, setSelectedEqId] = useState(myEquipment[0]?.id || '__new__');
  const [customEqName, setCustomEqName] = useState('');
  const [category, setCategory] = useState(myEquipment[0]?.category || EQUIPMENT_CATEGORIES[1]);
  const [condition, setCondition] = useState('Non-functional');
  const [issueCategory, setIssueCategory] = useState(ISSUE_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [reportedDate, setReportedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [priority, setPriority] = useState('Critical');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  if (!activeFacility) return null;

  const handleEquipmentChange = (eqId) => {
    setSelectedEqId(eqId);
    const match = myEquipment.find((e) => e.id === eqId);
    if (match) {
      setCategory(match.category);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setConfirmation(null);

    if (selectedEqId === '__new__' && !customEqName.trim()) {
      setError('Please enter the equipment identifier or name.');
      return;
    }
    if (!description.trim()) {
      setError('Please describe the malfunction or damage.');
      return;
    }

    try {
      const created = submitIssueReport({
        facilityId: activeFacility.id,
        equipmentId: selectedEqId,
        equipmentName: selectedEqId === '__new__' ? customEqName : '',
        category,
        condition,
        issueCategory,
        description,
        reportedDate,
        priority,
      });
      setConfirmation(created);
      setDescription('');
      setCustomEqName('');
    } catch (err) {
      setError(err.message || 'Could not submit issue report.');
    }
  };

  return (
    <>
      <FacilityHeader />

      <div className="portal-two-col-layout" style={{ marginTop: 20, alignItems: 'start' }}>
        {/* Left: Issue Report Form */}
        <section className="portal-panel-card">
          <div className="panel-sub-label">EQUIPMENT MAINTENANCE & FAULT REPORT</div>
          <h2 className="panel-main-title">Report equipment issue</h2>
          <p className="panel-description">
            Report malfunctioning, damaged, or abandoned solar equipment. Reporting immediately updates the facility&apos;s condition color on the Administrator GIS map while opening a <strong>Pending</strong> maintenance ticket.
          </p>

          <div className="gis-locked-banner">
            <Lock size={15} color="#0369a1" style={{ flexShrink: 0 }} />
            <div>
              <strong>Reporting for:</strong> {activeFacility.name} ({activeFacility.id})<br />
              <span>Woreda: <strong>{activeFacility.woredaLabel}</strong> · Zone: <strong>{activeFacility.zoneLabel}</strong> · Cannot report for another facility</span>
            </div>
          </div>

          {error && (
            <div className="gis-form-alert error">
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          {confirmation && (
            <div className="gis-form-alert success">
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              <div>
                <strong>Issue report submitted: {confirmation.id}</strong>
                <div>
                  <strong>{confirmation.equipmentName}</strong> updated to <strong>{confirmation.equipmentCondition}</strong>; maintenance ticket opened with status <strong>Pending</strong>. Check Admin Portal → GIS / Distribution Monitoring to see the live map color update!
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="gis-form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="iss-eq">Equipment Identifier / Name *</label>
              <select
                id="iss-eq"
                className="form-input"
                value={selectedEqId}
                onChange={(e) => handleEquipmentChange(e.target.value)}
              >
                {myEquipment.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.name} [{eq.id}] — currently {eq.condition}
                  </option>
                ))}
                <option value="__new__">+ Unlisted / Other equipment item</option>
              </select>
            </div>

            {selectedEqId === '__new__' && (
              <div className="form-group">
                <label className="form-label" htmlFor="iss-custom-name">Unlisted Equipment Name *</label>
                <input
                  id="iss-custom-name"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Ward B Solar Inverter 10kW"
                  value={customEqName}
                  onChange={(e) => setCustomEqName(e.target.value)}
                />
              </div>
            )}

            <div className="form-grid-2col" style={{ marginBottom: 0 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="iss-cat">Equipment Category *</label>
                <select
                  id="iss-cat"
                  className="form-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {EQUIPMENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="iss-type">Issue Category *</label>
                <select
                  id="iss-type"
                  className="form-input"
                  value={issueCategory}
                  onChange={(e) => setIssueCategory(e.target.value)}
                >
                  {ISSUE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Visual Condition Selector */}
            <div className="form-group">
              <label className="form-label">Current Equipment Condition * (updates GIS map color immediately)</label>
              <div className="gis-condition-radio-grid">
                {EQUIPMENT_CONDITIONS.map((cond) => {
                  const meta = getConditionMeta(cond);
                  const active = condition === cond;
                  return (
                    <button
                      key={cond}
                      type="button"
                      className={`gis-cond-radio-btn ${active ? 'active' : ''}`}
                      style={
                        active
                          ? {
                              background: meta.bg,
                              borderColor: meta.color,
                              color: meta.darkText,
                            }
                          : {}
                      }
                      onClick={() => setCondition(cond)}
                    >
                      <span className="gis-dot" style={{ background: meta.color }} />
                      <span>{cond}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-grid-2col" style={{ marginBottom: 0 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="iss-date">Date Reported *</label>
                <input
                  id="iss-date"
                  type="date"
                  className="form-input"
                  value={reportedDate}
                  onChange={(e) => setReportedDate(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="iss-prio">Priority *</label>
                <select
                  id="iss-prio"
                  className="form-input"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  {PRIORITY_LEVELS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="iss-desc">Issue Description *</label>
              <textarea
                id="iss-desc"
                rows={3}
                className="form-input form-textarea"
                placeholder="Describe fault codes, symptoms, affected hospital departments, and safety notes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 6 }}>
              <button
                type="button"
                className="btn-export"
                onClick={() => onNavigate('equipment')}
              >
                Back to Equipment
              </button>
              <button type="submit" className="gis-report-btn submit">
                <Wrench size={15} />
                <span>Submit Issue Report</span>
              </button>
            </div>
          </form>
        </section>

        {/* Right: Facility Issue History */}
        <section className="portal-panel-card">
          <div className="panel-sub-label">REPORTED BY {activeFacility.slotLabel.toUpperCase()}</div>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginBottom: 14 }}>
            Your maintenance issues ({myIssues.length})
          </h3>

          {myIssues.length === 0 ? (
            <div className="gis-empty-small">No issue reports submitted for {activeFacility.name} yet.</div>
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
                    <div className="gis-record-sub">{iss.issueCategory} · {iss.reportedDate}</div>
                    <div className="gis-record-desc">{iss.description}</div>
                    <div className="gis-record-footer">
                      <span
                        className="gis-cond-tag"
                        style={{ background: cMeta.bg, color: cMeta.darkText, border: `1px solid ${cMeta.border}` }}
                      >
                        <span className="gis-dot" style={{ background: cMeta.color }} />
                        {liveCond}
                      </span>
                      <span style={{ fontSize: 11, color: '#64748b' }}>Priority: {iss.priority}</span>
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
