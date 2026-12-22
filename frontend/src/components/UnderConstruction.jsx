import { Construction, ArrowLeft } from 'lucide-react';

/**
 * Minimal placeholder view for portal sections currently under construction.
 */
export default function UnderConstruction({ title, subtitle, onBackToDashboard }) {
  return (
    <section
      className="portal-panel-card"
      style={{
        marginTop: 20,
        minHeight: 420,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '48px 24px',
      }}
    >
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: 18,
          background: '#eff6ff',
          color: '#155dfc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 18,
          border: '1px solid #dbeafe',
        }}
      >
        <Construction size={30} />
      </div>

      <span
        style={{
          display: 'inline-block',
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: 1,
          textTransform: 'uppercase',
          color: '#155dfc',
          background: '#eff6ff',
          padding: '4px 12px',
          borderRadius: 20,
          marginBottom: 12,
        }}
      >
        Under Construction
      </span>

      <h2
        style={{
          fontSize: 24,
          fontWeight: 800,
          color: '#0f172a',
          marginBottom: 8,
        }}
      >
        {title || 'Page Under Construction'}
      </h2>

      <p
        style={{
          fontSize: 14,
          color: '#64748b',
          maxWidth: 440,
          lineHeight: 1.6,
          marginBottom: onBackToDashboard ? 24 : 0,
        }}
      >
        {subtitle || 'This section is currently under construction and will be available soon.'}
      </p>

      {onBackToDashboard && (
        <button
          type="button"
          className="btn-primary"
          onClick={onBackToDashboard}
        >
          <ArrowLeft size={15} />
          <span>Back to Dashboard</span>
        </button>
      )}
    </section>
  );
}
