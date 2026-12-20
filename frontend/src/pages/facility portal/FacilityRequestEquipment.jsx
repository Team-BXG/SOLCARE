import { useState } from 'react';
import FacilityHeader from './FacilityHeader';
import { useSolcare } from '../../context/SolcareContext';
import {
  EQUIPMENT_CATEGORIES,
  PRIORITY_LEVELS,
  WORKFLOW_STATUS_META,
} from '../../data/gisDemoData';
import { CheckCircle2, Lock, Send, AlertCircle } from 'lucide-react';

export default function FacilityRequestEquipment({ onNavigate }) {
  const { activeFacility, gisRequests, submitEquipmentRequest } = useSolcare();

  const [category, setCategory] = useState(EQUIPMENT_CATEGORIES[0]);
  const [equipmentName, setEquipmentName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState('');
  const [priority, setPriority] = useState('High');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  if (!activeFacility) return null;

  const myRequests = gisRequests.filter((r) => r.facilityId === activeFacility.id);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setConfirmation(null);

    if (!equipmentName.trim()) {
      setError('Please enter the equipment name or type.');
      return;
    }
    const qtyNum = Number(quantity);
    if (!Number.isFinite(qtyNum) || qtyNum < 1) {
      setError('Requested quantity must be at least 1.');
      return;
    }
    if (!reason.trim()) {
      setError('Please provide the reason for this equipment request.');
      return;
    }

    try {
      const created = submitEquipmentRequest({
        facilityId: activeFacility.id,
        category,
        equipmentName,
        quantity: qtyNum,
        reason,
        priority,
        notes,
      });
      setConfirmation(created);
      setEquipmentName('');
      setQuantity('1');
      setReason('');
      setNotes('');
    } catch (err) {
      setError(err.message || 'Could not submit equipment request.');
    }
  };

  return (
    <>
      <FacilityHeader />

      <div className="portal-two-col-layout" style={{ marginTop: 20, alignItems: 'start' }}>
        {/* Left: Request Form */}
        <section className="portal-panel-card">
          <div className="panel-sub-label">NEW SOLAR EQUIPMENT REQUEST</div>
          <h2 className="panel-main-title">Request solar equipment</h2>
          <p className="panel-description">
            Submit a new equipment request linked directly to your facility and Amhara woreda. It appears immediately on the Administrator GIS map.
          </p>

          {/* Locked Facility & Woreda Association */}
          <div className="gis-locked-banner">
            <Lock size={15} color="#0369a1" style={{ flexShrink: 0 }} />
            <div>
              <strong>Submitting for:</strong> {activeFacility.name} ({activeFacility.id})<br />
              <span>Woreda: <strong>{activeFacility.woredaLabel}</strong> · Zone: <strong>{activeFacility.zoneLabel}</strong> · Locked to active facility account</span>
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
                <strong>Request submitted: {confirmation.id}</strong>
                <div>
                  {confirmation.quantity}× {confirmation.equipmentName} recorded for {activeFacility.woredaLabel} with status <strong>Pending</strong>. Switch to Admin Portal → GIS / Distribution Monitoring to view it live on the map.
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="gis-form-grid">
            <div className="form-grid-2col" style={{ marginBottom: 0 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="req-category">Equipment Category *</label>
                <select
                  id="req-category"
                  className="form-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {EQUIPMENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="req-priority">Priority *</label>
                <select
                  id="req-priority"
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

            <div className="form-grid-2col" style={{ marginBottom: 0 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="req-name">Equipment Name / Type *</label>
                <input
                  id="req-name"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Hybrid Solar Inverter 20kW"
                  value={equipmentName}
                  onChange={(e) => setEquipmentName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="req-qty">Requested Quantity *</label>
                <input
                  id="req-qty"
                  type="number"
                  min="1"
                  max="500"
                  className="form-input"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="req-reason">Reason for Request *</label>
              <textarea
                id="req-reason"
                rows={3}
                className="form-input form-textarea"
                placeholder="Explain clinical or energy continuity need (e.g. ICU backup expansion, replacing degraded unit)..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="req-notes">Additional Notes (Optional)</label>
              <textarea
                id="req-notes"
                rows={2}
                className="form-input form-textarea"
                placeholder="Installation constraints, rooftop access, voltage specs, etc."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 6 }}>
              <button
                type="button"
                className="btn-export"
                onClick={() => onNavigate('equipment')}
              >
                View Facility Equipment
              </button>
              <button type="submit" className="btn-primary">
                <Send size={15} />
                <span>Submit Equipment Request</span>
              </button>
            </div>
          </form>
        </section>

        {/* Right: Facility's Submitted Requests Live List */}
        <section className="portal-panel-card">
          <div className="panel-sub-label">SUBMITTED BY {activeFacility.slotLabel.toUpperCase()}</div>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginBottom: 14 }}>
            Your equipment requests ({myRequests.length})
          </h3>

          {myRequests.length === 0 ? (
            <div className="gis-empty-small">No requests submitted for {activeFacility.name} yet.</div>
          ) : (
            <div className="gis-records-stack">
              {myRequests.map((req) => {
                const stMeta = WORKFLOW_STATUS_META[req.status] || WORKFLOW_STATUS_META.Pending;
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
                    <div className="gis-record-sub">{req.category} · {req.priority} · {req.submittedDate}</div>
                    <div className="gis-record-desc">{req.reason}</div>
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
