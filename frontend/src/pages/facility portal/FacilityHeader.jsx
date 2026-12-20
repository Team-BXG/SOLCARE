import { CheckCircle, MapPin } from 'lucide-react';
import { useSolcare } from '../../context/SolcareContext';

export default function FacilityHeader() {
  const { activeFacility } = useSolcare();

  const name = activeFacility?.name || 'Bahir Dar Felege Demo Hospital';
  const woredaLabel = activeFacility?.woredaLabel || 'Bahir Dar';
  const zoneLabel = activeFacility?.zoneLabel || 'Bahir Dar Special Zone';
  const slot = activeFacility?.slotLabel || 'Facility A';

  return (
    <section className="banner-workspace-card">
      <div>
        <div className="sub-header">
          {slot.toUpperCase()} · {name.toUpperCase()}
        </div>
        <h2>Facility solar &amp; demand workspace</h2>
        <p style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <MapPin size={13} style={{ flexShrink: 0 }} />
          <span>
            <strong>{woredaLabel} Woreda</strong>, {zoneLabel}, Amhara Region · All submissions sync live to Administrator GIS Monitoring.
          </span>
        </p>
      </div>
      <div className="header-badge-pill verified">
        <CheckCircle size={14} />
        <span>DEMO FACILITY ({activeFacility?.id || 'FAC-AMH-001'})</span>
      </div>
    </section>
  );
}
