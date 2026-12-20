import { useState } from 'react';
import FacilitySidebar from './FacilitySidebar';
import FacilityDashboard from './FacilityDashboard';
import FacilityEquipment from './FacilityEquipment';
import FacilityRequestEquipment from './FacilityRequestEquipment';
import FacilityReportIssue from './FacilityReportIssue';
import MyProfile from './MyProfile';
import MyRequests from './MyRequests';
import Documents from './Documents';
import Notifications from './Notifications';
import SubmitDemand from './SubmitDemand';
import RequestModal from './RequestModal';
import { initialProfileData, documentsList } from './mockData';
import { useSolcare } from '../../context/SolcareContext';
import { Menu } from 'lucide-react';

export default function FacilityPortalPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Synchronized Solcare Context
  const {
    demands,
    notifications,
    registerDemand,
    activeFacility,
    gisEquipment,
    gisRequests,
    gisIssues,
  } = useSolcare();

  const [profileOverrides, setProfileOverrides] = useState({});

  const profileData = activeFacility
    ? {
        facilityName: activeFacility.name,
        facilityType: activeFacility.type,
        region: activeFacility.region,
        zone: `${activeFacility.zoneLabel} (${activeFacility.woredaLabel})`,
        contactPerson: activeFacility.contactPerson,
        phone: activeFacility.phone,
        email: activeFacility.email,
        bedCapacity: activeFacility.bedCapacity,
        criticalDepartments: activeFacility.criticalDepartments,
        energyInfrastructure: activeFacility.energyInfrastructure,
        ...(profileOverrides[activeFacility.id] || {}),
      }
    : initialProfileData;

  const setProfileData = (updater) => {
    if (!activeFacility) return;
    setProfileOverrides((prev) => {
      const current = { ...profileData, ...(prev[activeFacility.id] || {}) };
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { ...prev, [activeFacility.id]: next };
    });
  };

  // Live metrics strictly for the currently selected demo facility
  const myEquipment = gisEquipment.filter((eq) => eq.facilityId === activeFacility?.id);
  const myRequests = gisRequests.filter((r) => r.facilityId === activeFacility?.id);
  const myIssues = gisIssues.filter((i) => i.facilityId === activeFacility?.id);

  const functionalCount = myEquipment.filter((e) => e.condition === 'Functional').length;
  const issueCount = myEquipment.filter((e) => e.condition !== 'Functional').length;
  const pendingReqCount = myRequests.filter((r) => r.status === 'Pending').length;
  const openTicketCount = myIssues.filter((i) => i.issueStatus !== 'Resolved').length;

  const horizontalStats = [
    {
      label: 'SOLAR EQUIPMENT',
      value: String(myEquipment.length).padStart(2, '0'),
      sub: `${functionalCount} functional`,
    },
    {
      label: 'NEEDS ATTENTION',
      value: String(issueCount).padStart(2, '0'),
      sub: 'Partial / non-func / abandoned',
    },
    {
      label: 'EQUIPMENT REQUESTS',
      value: String(myRequests.length).padStart(2, '0'),
      sub: `${pendingReqCount} pending review`,
    },
    {
      label: 'OPEN ISSUES',
      value: String(openTicketCount).padStart(2, '0'),
      sub: 'Maintenance tickets',
    },
  ];

  // Combine latest GIS requests, GIS issues, and legacy demands for the activity feed
  const activities = [
    ...myRequests.slice(0, 2).map((r) => ({
      date: r.submittedDate.slice(5),
      title: `Request ${r.id}: ${r.quantity}× ${r.equipmentName}`,
      desc: `Status: ${r.status} · Priority: ${r.priority}`,
    })),
    ...myIssues.slice(0, 2).map((i) => ({
      date: i.reportedDate.slice(5),
      title: `Issue ${i.id}: ${i.equipmentName}`,
      desc: `Condition: ${i.equipmentCondition} · Ticket: ${i.issueStatus}`,
    })),
    ...demands.slice(0, 1).map((d) => ({
      date: d.date?.slice(0, 6)?.toUpperCase() || 'RECENT',
      title: `Demand ${d.id}: ${d.requirement || d.summary}`,
      desc: `Legacy demand status: ${d.status}`,
    })),
  ].slice(0, 4);

  const handleDemandSubmitted = (newDemandData) => {
    registerDemand({
      ...newDemandData,
      facility: activeFacility?.name || newDemandData.facility,
      region: activeFacility?.region || newDemandData.region,
      zone: activeFacility?.zoneLabel || newDemandData.zone,
      woreda: activeFacility?.woredaLabel || newDemandData.woreda,
    });
    setActiveTab('requests');
  };

  return (
    <div className="portal-layout">
      {/* Mobile Top Bar */}
      <div className="mobile-header-bar">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
          <span>Menu</span>
        </button>
        <div className="mobile-brand-title">
          <span>{activeFacility?.slotLabel || 'Facility Portal'}</span>
          <span className="mobile-portal-badge">Demo</span>
        </div>
      </div>

      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Standalone Facility Sidebar */}
      <FacilitySidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* Main Content Area */}
      <main className="portal-main">
        {activeTab === 'dashboard' && (
          <FacilityDashboard
            stats={horizontalStats}
            activities={activities}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'equipment' && (
          <FacilityEquipment onNavigate={setActiveTab} />
        )}

        {activeTab === 'request-equipment' && (
          <FacilityRequestEquipment key={activeFacility?.id} onNavigate={setActiveTab} />
        )}

        {activeTab === 'report-issue' && (
          <FacilityReportIssue key={activeFacility?.id} onNavigate={setActiveTab} />
        )}

        {activeTab === 'profile' && (
          <MyProfile
            profileData={profileData}
            setProfileData={setProfileData}
          />
        )}

        {activeTab === 'submit' && (
          <SubmitDemand
            onNavigate={setActiveTab}
            onDemandSubmitted={handleDemandSubmitted}
          />
        )}

        {activeTab === 'requests' && (
          <MyRequests
            onSelectRequest={setSelectedRequest}
            onEditRequest={setSelectedRequest}
          />
        )}

        {activeTab === 'documents' && (
          <Documents
            documents={documentsList}
          />
        )}

        {activeTab === 'notifications' && (
          <Notifications
            notifications={notifications}
          />
        )}
      </main>

      {/* Request Details Modal */}
      <RequestModal
        selectedRequest={selectedRequest}
        onClose={() => setSelectedRequest(null)}
      />
    </div>
  );
}
