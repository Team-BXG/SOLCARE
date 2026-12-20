import {
  Sun,
  Building2,
  LayoutDashboard,
  User,
  FilePlus,
  ListTodo,
  FolderOpen,
  Bell,
  LogOut,
  Package,
  Wrench,
  PlusCircle,
  MapPin,
  X,
} from 'lucide-react';
import { useSolcare } from '../../context/SolcareContext';

export default function FacilitySidebar({
  activeTab,
  setActiveTab,
  sidebarOpen,
  setSidebarOpen,
}) {
  const { gisFacilities, activeFacility, activeFacilityId, setActiveFacilityId } = useSolcare();

  const navItems = [
    { id: 'dashboard', label: 'My Dashboard', icon: LayoutDashboard },
    { id: 'equipment', label: 'Equipment & Issues', icon: Package },
    { id: 'request-equipment', label: 'Request Equipment', icon: PlusCircle },
    { id: 'report-issue', label: 'Report Issue', icon: Wrench },
    { id: 'requests', label: 'My Requests', icon: ListTodo },
    { id: 'submit', label: 'Submit Demand', icon: FilePlus },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'documents', label: 'Documents', icon: FolderOpen },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ];

  return (
    <aside className={`portal-sidebar ${sidebarOpen ? 'mobile-open' : ''}`}>
      <button
        type="button"
        className="sidebar-close-btn"
        onClick={() => setSidebarOpen(false)}
        aria-label="Close navigation menu"
      >
        <X size={18} />
      </button>

      <div className="sidebar-header">
        <div className="brand-badge">
          <div className="brand-icon-box cyan">
            <Sun size={22} />
          </div>
          <div className="brand-text">
            <h2>Hospital Solar Portal</h2>
            <p>Demand &amp; GIS monitoring</p>
          </div>
        </div>
      </div>

      {/* Active Demo Facility Identity & Account Switcher */}
      <div className="user-identity-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="user-identity-avatar">
            <Building2 size={18} />
          </div>
          <div className="user-identity-info" style={{ minWidth: 0 }}>
            <div className="sub-label">Active Demo Account</div>
            <div className="user-name">{activeFacility?.slotLabel || 'Facility A'}</div>
            <div className="user-desc" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {activeFacility?.name}
            </div>
          </div>
        </div>

        <div className="gis-facility-switcher-box">
          <label htmlFor="facility-account-switcher" className="gis-switcher-label">
            Switch Simulated Facility
          </label>
          <select
            id="facility-account-switcher"
            className="gis-switcher-select"
            value={activeFacilityId}
            onChange={(e) => setActiveFacilityId(e.target.value)}
          >
            {gisFacilities.map((fac) => (
              <option key={fac.id} value={fac.id}>
                {fac.slotLabel}: {fac.woredaLabel} ({fac.zoneLabel})
              </option>
            ))}
          </select>
          <div className="gis-switcher-woreda-hint">
            <MapPin size={11} />
            <span>{activeFacility?.woredaLabel}, {activeFacility?.zoneLabel}</span>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(item.id);
                setSidebarOpen(false);
              }}
            >
              <Icon size={16} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <button
          type="button"
          className="logout-btn"
          onClick={() => alert('Demo simulation mode — use the switcher above to change facility accounts.')}
        >
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
