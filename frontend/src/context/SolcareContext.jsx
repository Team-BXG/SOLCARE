import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  initialDemands,
  initialFacilities,
  initialSuppliers,
} from '../pages/admin/mockData';
import { STATUS_MAP } from './statusConstants';
import { getInitialGisDemoData } from '../data/gisDemoData';

const SolcareContext = createContext(null);

const STORAGE_KEYS = {
  DEMANDS: 'solcare_demands',
  FACILITIES: 'solcare_facilities',
  SUPPLIERS: 'solcare_suppliers',
  NOTIFICATIONS: 'solcare_notifications',
  GIS_FACILITIES: 'solcare_gis_facilities',
  GIS_EQUIPMENT: 'solcare_gis_equipment',
  GIS_REQUESTS: 'solcare_gis_requests',
  GIS_ISSUES: 'solcare_gis_issues',
  GIS_ACTIVE_FACILITY: 'solcare_gis_active_facility',
};

function readStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.warn(`Failed reading ${key} from localStorage:`, e);
  }
  return fallback;
}

function generateUniqueId(prefix) {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${Date.now().toString().slice(-4)}${rand.toString().slice(-2)}`;
}

export function SolcareProvider({ children }) {
  // 1. Demands / Requests State
  const [demands, setDemands] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DEMANDS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed reading demands from localStorage:', e);
    }
    return initialDemands.map((d) => ({
      ...d,
      urgency: d.urgency || 'High',
      severity: d.severity || 'Critical',
      supplyStage: d.supplyStage || (d.status === 'Completed' ? 'Installation Completed' : d.status === 'In Progress' ? 'Dispatched' : 'Pending Claim'),
      installedCapacity: d.installedCapacity || d.requirement || '35 kWp solar PV',
      assessmentNotes: d.assessmentNotes || (d.techAssessment === 'Complete' ? 'Technically assessed and sizing approved by Regional Engineering Desk.' : ''),
      recommendations: d.recommendations || 'Recommended hybrid system with Lithium-ion battery bank for continuous critical ward coverage.',
      decision: d.decision || (d.techAssessment === 'Complete' ? 'Approved' : 'Pending'),
      assessmentDate: d.assessmentDate || d.date,
    }));
  });

  // 2. Facilities
  const [facilities, setFacilities] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.FACILITIES);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn(e);
    }
    return initialFacilities;
  });

  // 3. Suppliers
  const [suppliers] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SUPPLIERS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn(e);
    }
    return initialSuppliers;
  });

  // 4. Notifications Feed
  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn(e);
    }
    return [
      {
        id: 'notif-1',
        title: 'Technical assessment completed',
        text: 'REQ-2025-001 (Hawassa General Hospital) has been technically assessed and is ready for supplier release.',
        time: 'TODAY, 09:40',
        color: 'teal',
      },
      {
        id: 'notif-2',
        title: 'Solar supply dispatched',
        text: 'Bright Solar PLC dispatched 350kWp equipment for Gondar University Hospital.',
        time: 'YESTERDAY, 16:10',
        color: 'blue',
      },
      {
        id: 'notif-3',
        title: 'New demand submitted',
        text: 'Adama Medical Center demand entered technical assessment queue.',
        time: 'MAR-04, 11:25',
        color: 'amber',
      },
    ];
  });

  // 5. Centralized GIS Simulation State (3 Amhara Demo Facilities)
  const [gisFacilities, setGisFacilities] = useState(() =>
    readStorage(STORAGE_KEYS.GIS_FACILITIES, getInitialGisDemoData().facilities)
  );
  const [gisEquipment, setGisEquipment] = useState(() =>
    readStorage(STORAGE_KEYS.GIS_EQUIPMENT, getInitialGisDemoData().equipment)
  );
  const [gisRequests, setGisRequests] = useState(() =>
    readStorage(STORAGE_KEYS.GIS_REQUESTS, getInitialGisDemoData().requests)
  );
  const [gisIssues, setGisIssues] = useState(() =>
    readStorage(STORAGE_KEYS.GIS_ISSUES, getInitialGisDemoData().issues)
  );
  const [activeFacilityId, setActiveFacilityIdState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.GIS_ACTIVE_FACILITY);
      if (saved) return saved;
    } catch (e) {
      console.warn(e);
    }
    return 'FAC-AMH-001';
  });

  // Save to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DEMANDS, JSON.stringify(demands));
    } catch (e) {
      console.error('Failed saving demands to localStorage:', e);
    }
  }, [demands]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.FACILITIES, JSON.stringify(facilities));
    } catch (e) {
      console.error(e);
    }
  }, [facilities]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(suppliers));
    } catch (e) {
      console.error(e);
    }
  }, [suppliers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
    } catch (e) {
      console.error(e);
    }
  }, [notifications]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.GIS_FACILITIES, JSON.stringify(gisFacilities));
    } catch (e) {
      console.error(e);
    }
  }, [gisFacilities]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.GIS_EQUIPMENT, JSON.stringify(gisEquipment));
    } catch (e) {
      console.error(e);
    }
  }, [gisEquipment]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.GIS_REQUESTS, JSON.stringify(gisRequests));
    } catch (e) {
      console.error(e);
    }
  }, [gisRequests]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.GIS_ISSUES, JSON.stringify(gisIssues));
    } catch (e) {
      console.error(e);
    }
  }, [gisIssues]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.GIS_ACTIVE_FACILITY, activeFacilityId);
    } catch (e) {
      console.error(e);
    }
  }, [activeFacilityId]);

  // Cross-tab synchronization via localStorage storage events
  useEffect(() => {
    const handleStorageSync = (e) => {
      if (!e.key || !e.newValue) return;
      try {
        if (e.key === STORAGE_KEYS.GIS_FACILITIES) setGisFacilities(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.GIS_EQUIPMENT) setGisEquipment(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.GIS_REQUESTS) setGisRequests(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.GIS_ISSUES) setGisIssues(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEYS.GIS_ACTIVE_FACILITY) setActiveFacilityIdState(e.newValue);
      } catch (err) {
        console.warn('Storage sync error:', err);
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  // Helper: Add Notification
  const addNotification = (title, text, color = 'teal') => {
    const newNotif = {
      id: `notif-${Date.now()}`,
      title,
      text,
      time: 'JUST NOW',
      color,
    };
    setNotifications((prev) => [newNotif, ...prev.slice(0, 19)]);
  };

  // -------------------------------------------------------------
  // ACTION: Register New Energy Request (Facility or Admin Portal)
  // -------------------------------------------------------------
  const registerDemand = (demandData) => {
    const nextSeq = demands.length + 1;
    const reqYear = new Date().getFullYear();
    const generatedId = `REQ-${reqYear}-${String(nextSeq).padStart(3, '0')}`;

    const newDemand = {
      id: generatedId,
      facility: demandData.facility || demandData.facilityInfo?.name || 'Hawassa General Hospital',
      type: demandData.type || demandData.facilityInfo?.level || 'General Hospital',
      region: demandData.region || demandData.facilityInfo?.region || 'Sidama',
      regionZone: demandData.regionZone || `${demandData.region || 'Sidama'} ${demandData.zone || 'Hawassa'}`,
      woreda: demandData.woreda || demandData.facilityInfo?.woreda || 'Hawassa City',
      requirement: demandData.requirement || `${demandData.calculated?.suggestedKwp || 35} kWp Solar PV + Battery`,
      status: 'Under Verification',
      statusClass: 'verification',
      techAssessment: 'Not Started',
      techClass: 'not-started',
      supplier: '—',
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      updatedDate: `Updated ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`,
      urgency: demandData.urgency || 'High',
      severity: demandData.severity || 'Critical',
      criticalDepartments: demandData.criticalDepartments || 'ICU, Operating Room, Laboratory, Emergency',
      summary: demandData.requirement || `${demandData.calculated?.suggestedKwp || 35} kWp Solar System`,
      submittedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      lastUpdated: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      capacity: `${demandData.calculated?.suggestedKwp || 35} kWp`,
      departments: demandData.criticalDepartments || 'ICU, Operating Room, Laboratory, Emergency',
      calculated: demandData.calculated || null,
      existingEquipment: demandData.existingEquipment || [],
      additionalEquipment: demandData.additionalEquipment || [],
      supplyStage: 'Pending Verification',
      decision: 'Pending',
    };

    setDemands((prev) => [newDemand, ...prev]);

    // Check if facility exists in directory, add if not
    setFacilities((prev) => {
      const exists = prev.some((f) => f.name.toLowerCase() === newDemand.facility.toLowerCase());
      if (exists) return prev;
      return [
        ...prev,
        {
          name: newDemand.facility,
          type: newDemand.type,
          region: newDemand.region,
          zone: demandData.zone || newDemand.region,
          woreda: newDemand.woreda,
        },
      ];
    });

    addNotification(
      'New demand request registered',
      `${newDemand.id} submitted for ${newDemand.facility} (${newDemand.requirement}).`,
      'amber'
    );

    return newDemand;
  };

  // -------------------------------------------------------------
  // ACTION: Update an existing demand (general edit)
  // -------------------------------------------------------------
  const updateDemand = (id, updates) => {
    setDemands((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const statusMeta = STATUS_MAP[updates.status] || { class: d.statusClass || 'progress' };
        return {
          ...d,
          ...updates,
          statusClass: updates.status ? statusMeta.class : d.statusClass,
          updatedDate: `Updated ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`,
          lastUpdated: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        };
      })
    );
  };

  // -------------------------------------------------------------
  // ACTION: Delete a demand
  // -------------------------------------------------------------
  const deleteDemand = (id) => {
    setDemands((prev) => prev.filter((d) => d.id !== id));
    addNotification('Demand request deleted', `Request ${id} was removed from the registry.`, 'amber');
  };

  // -------------------------------------------------------------
  // ACTION: Complete Technical Assessment (Engineer Desk)
  // -------------------------------------------------------------
  const completeAssessment = (id, assessmentData) => {
    const {
      severity = 'Critical',
      urgency = 'High',
      findings = '',
      recommendations = '',
      decision = 'Approved',
      recommendedKwp = 35,
      batteryKwh = 70,
    } = assessmentData;

    let newStatus = 'Technically Assessed';
    let newStatusClass = 'assessed';
    let newTechStatus = 'Complete';
    let newTechClass = 'complete';

    if (decision === 'Returned') {
      newStatus = 'Returned';
      newStatusClass = 'progress';
      newTechStatus = 'Requires Revision';
      newTechClass = 'revision';
    } else if (decision === 'Rejected') {
      newStatus = 'Returned';
      newStatusClass = 'revision';
      newTechStatus = 'Requires Revision';
      newTechClass = 'revision';
    } else if (decision === 'Approved') {
      newStatus = 'Technically Assessed';
      newStatusClass = 'assessed';
      newTechStatus = 'Complete';
      newTechClass = 'complete';
    }

    setDemands((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        return {
          ...d,
          severity,
          urgency,
          assessmentNotes: findings,
          recommendations,
          decision,
          status: newStatus,
          statusClass: newStatusClass,
          techAssessment: newTechStatus,
          techClass: newTechClass,
          requirement: recommendedKwp ? `${recommendedKwp} kWp solar PV + ${batteryKwh} kWh battery` : d.requirement,
          capacity: recommendedKwp ? `${recommendedKwp} kWp` : d.capacity,
          updatedDate: `Updated ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`,
          lastUpdated: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
          supplyStage: decision === 'Approved' ? 'Ready for Supplier Release' : d.supplyStage,
        };
      })
    );

    addNotification(
      `Assessment ${decision}: ${id}`,
      `Technical assessment completed for ${id}. Status updated to "${newStatus}".`,
      decision === 'Approved' ? 'teal' : 'amber'
    );
  };

  // -------------------------------------------------------------
  // ACTION: Release / Assign Demand to Supplier
  // -------------------------------------------------------------
  const assignSupplier = (id, supplierName) => {
    setDemands((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        return {
          ...d,
          supplier: supplierName,
          status: 'Released to Supplier',
          statusClass: 'released',
          supplyStage: 'Supplier Claimed',
          updatedDate: `Updated ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`,
        };
      })
    );

    addNotification(
      'Demand released to supplier',
      `${id} assigned to ${supplierName} for fulfillment.`,
      'blue'
    );
  };

  // -------------------------------------------------------------
  // ACTION: Update Supply Tracking Stages
  // -------------------------------------------------------------
  const updateSupplyStage = (id, stage, notes = '') => {
    let newStatus = 'In Progress';
    let newStatusClass = 'progress';

    if (stage === 'Supplier Accepted') {
      newStatus = 'Supplier Accepted';
      newStatusClass = 'assessed';
    } else if (stage === 'Completed' || stage === 'Installation Completed') {
      newStatus = 'Completed';
      newStatusClass = 'completed';
    } else {
      newStatus = 'In Progress';
      newStatusClass = 'progress';
    }

    setDemands((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        return {
          ...d,
          status: newStatus,
          statusClass: newStatusClass,
          supplyStage: stage,
          supplyNotes: notes || d.supplyNotes,
          updatedDate: `Updated ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`,
          lastUpdated: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        };
      })
    );

    addNotification(
      `Supply Stage: ${stage}`,
      `${id} advanced to "${stage}". Overall status: "${newStatus}".`,
      stage.includes('Completed') ? 'teal' : 'blue'
    );
  };

  // -------------------------------------------------------------
  // GIS SIMULATION ACTIONS (Shared across Admin GIS & 3 Facility Portals)
  // -------------------------------------------------------------
  const activeFacility =
    gisFacilities.find((f) => f.id === activeFacilityId) || gisFacilities[0] || null;

  const setActiveFacilityId = (facilityId) => {
    if (gisFacilities.some((f) => f.id === facilityId)) {
      setActiveFacilityIdState(facilityId);
    }
  };

  // A. Submit a new solar equipment request (locked strictly to active facility)
  const submitEquipmentRequest = (payload) => {
    const facility = gisFacilities.find((f) => f.id === activeFacilityId);
    if (!facility) {
      throw new Error('No active facility selected.');
    }
    if (payload.facilityId && payload.facilityId !== facility.id) {
      throw new Error('Cannot submit a request for another facility or woreda.');
    }
    const today = new Date().toISOString().slice(0, 10);
    const newRequest = {
      id: generateUniqueId('REQ-GIS'),
      facilityId: facility.id,
      woredaGid3: facility.gid3,
      category: payload.category,
      equipmentName: String(payload.equipmentName || '').trim(),
      quantity: Math.max(1, Number(payload.quantity) || 1),
      reason: String(payload.reason || '').trim(),
      priority: payload.priority || 'Medium',
      notes: String(payload.notes || '').trim(),
      status: 'Pending',
      submittedDate: today,
      updatedDate: today,
      isDemo: true,
    };

    setGisRequests((prev) => [newRequest, ...prev]);
    addNotification(
      `New equipment request: ${newRequest.id}`,
      `${facility.name} (${facility.woredaLabel}) requested ${newRequest.quantity}× ${newRequest.equipmentName}.`,
      'amber'
    );
    return newRequest;
  };

  // B. Submit an equipment issue report (locked strictly to active facility)
  // Immediately updates linked equipment condition (or registers new tracked item)
  // while keeping maintenance issue status independently at "Pending".
  const submitIssueReport = (payload) => {
    const facility = gisFacilities.find((f) => f.id === activeFacilityId);
    if (!facility) {
      throw new Error('No active facility selected.');
    }
    if (payload.facilityId && payload.facilityId !== facility.id) {
      throw new Error('Cannot report an issue for another facility or woreda.');
    }

    const today = new Date().toISOString().slice(0, 10);
    const reportedCondition = payload.condition || 'Non-functional';
    let targetEquipmentId = payload.equipmentId || '';
    let resolvedEquipmentName = String(payload.equipmentName || '').trim();

    if (targetEquipmentId && targetEquipmentId !== '__new__') {
      const existing = gisEquipment.find(
        (eq) => eq.id === targetEquipmentId && eq.facilityId === facility.id
      );
      if (existing) {
        resolvedEquipmentName = existing.name;
        setGisEquipment((prev) =>
          prev.map((eq) =>
            eq.id === existing.id
              ? { ...eq, condition: reportedCondition, lastInspected: payload.reportedDate || today }
              : eq
          )
        );
      } else {
        targetEquipmentId = '';
      }
    }

    if (!targetEquipmentId || targetEquipmentId === '__new__') {
      targetEquipmentId = generateUniqueId('EQ');
      const createdEq = {
        id: targetEquipmentId,
        facilityId: facility.id,
        woredaGid3: facility.gid3,
        category: payload.category,
        name: resolvedEquipmentName || `${payload.category} (Reported)`,
        model: 'Reported via Facility Portal',
        quantity: 1,
        condition: reportedCondition,
        installedDate: today,
        lastInspected: payload.reportedDate || today,
        supplier: 'Facility Reported',
        notes: String(payload.description || '').trim(),
        isDemo: true,
      };
      resolvedEquipmentName = createdEq.name;
      setGisEquipment((prev) => [createdEq, ...prev]);
    }

    const newIssue = {
      id: generateUniqueId('ISS-GIS'),
      facilityId: facility.id,
      woredaGid3: facility.gid3,
      equipmentId: targetEquipmentId,
      equipmentName: resolvedEquipmentName,
      category: payload.category,
      equipmentCondition: reportedCondition,
      issueCategory: payload.issueCategory || 'Other Technical Issue',
      description: String(payload.description || '').trim(),
      reportedDate: payload.reportedDate || today,
      priority: payload.priority || 'High',
      issueStatus: 'Pending',
      updatedDate: today,
      isDemo: true,
    };

    setGisIssues((prev) => [newIssue, ...prev]);
    addNotification(
      `Issue reported (${reportedCondition}): ${newIssue.id}`,
      `${facility.name} (${facility.woredaLabel}) reported ${newIssue.equipmentName} as ${reportedCondition}. Maintenance status: Pending.`,
      reportedCondition === 'Non-functional' ? 'amber' : 'blue'
    );
    return newIssue;
  };

  // Admin: update equipment request workflow status (Pending / Approved / In Progress / Resolved)
  const updateGisRequestStatus = (requestId, status) => {
    const today = new Date().toISOString().slice(0, 10);
    setGisRequests((prev) =>
      prev.map((req) => (req.id === requestId ? { ...req, status, updatedDate: today } : req))
    );
    addNotification(
      `Request ${requestId} updated`,
      `Equipment request status changed to "${status}".`,
      status === 'Resolved' ? 'teal' : 'blue'
    );
  };

  // Admin: update maintenance issue status INDEPENDENTLY of equipment condition
  const updateGisIssueStatus = (issueId, issueStatus) => {
    const today = new Date().toISOString().slice(0, 10);
    setGisIssues((prev) =>
      prev.map((iss) => (iss.id === issueId ? { ...iss, issueStatus, updatedDate: today } : iss))
    );
    addNotification(
      `Maintenance issue ${issueId}`,
      `Issue workflow status updated to "${issueStatus}" (equipment condition unchanged).`,
      issueStatus === 'Resolved' ? 'teal' : 'blue'
    );
  };

  // Admin: update equipment condition directly (updates map indicator color & KPIs immediately)
  const updateEquipmentCondition = (equipmentId, condition) => {
    const today = new Date().toISOString().slice(0, 10);
    setGisEquipment((prev) =>
      prev.map((eq) =>
        eq.id === equipmentId ? { ...eq, condition, lastInspected: today } : eq
      )
    );
    addNotification(
      `Equipment condition updated`,
      `Record ${equipmentId} marked as "${condition}". GIS map indicators refreshed.`,
      condition === 'Functional' ? 'teal' : 'amber'
    );
  };

  // Reset all GIS simulation data back to original demo baseline
  const resetGisDemoData = () => {
    const fresh = getInitialGisDemoData();
    setGisFacilities(fresh.facilities);
    setGisEquipment(fresh.equipment);
    setGisRequests(fresh.requests);
    setGisIssues(fresh.issues);
    setActiveFacilityIdState(fresh.activeFacilityId);
    Object.values({
      GIS_FACILITIES: STORAGE_KEYS.GIS_FACILITIES,
      GIS_EQUIPMENT: STORAGE_KEYS.GIS_EQUIPMENT,
      GIS_REQUESTS: STORAGE_KEYS.GIS_REQUESTS,
      GIS_ISSUES: STORAGE_KEYS.GIS_ISSUES,
      GIS_ACTIVE_FACILITY: STORAGE_KEYS.GIS_ACTIVE_FACILITY,
    }).forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch (e) {
        console.warn(e);
      }
    });
    addNotification(
      'Demo data restored',
      'Amhara GIS simulation records, requests, and issues were reset to the initial sample dataset.',
      'teal'
    );
  };

  // -------------------------------------------------------------
  // Calculated Statistics for Admin, Engineer & Supplier Dashboards
  // -------------------------------------------------------------
  const stats = [
    {
      label: 'Total Facilities',
      value: String(facilities.length),
      trend: '↑ Synchronized live',
      up: true,
      icon: 'Building2',
      color: 'blue',
    },
    {
      label: 'Total Demands',
      value: String(demands.length),
      trend: `↑ ${demands.length} records active`,
      up: true,
      icon: 'FileText',
      color: 'blue',
    },
    {
      label: 'Pending Verification',
      value: String(demands.filter((d) => d.status === 'Under Verification' || d.status === 'Draft').length),
      trend: 'Queue awaiting review',
      up: false,
      icon: 'ShieldAlert',
      color: 'amber',
    },
    {
      label: 'Under Technical Assessment',
      value: String(demands.filter((d) => d.techAssessment === 'In Review' || d.status === 'Under Technical Assessment').length),
      trend: 'Field desk reviews',
      up: true,
      icon: 'Gauge',
      color: 'amber',
    },
    {
      label: 'Technically Assessed',
      value: String(demands.filter((d) => d.status === 'Technically Assessed' || d.techAssessment === 'Complete').length),
      trend: 'Ready for release',
      up: true,
      icon: 'ClipboardCheck',
      color: 'teal',
    },
    {
      label: 'Sent to Suppliers',
      value: String(demands.filter((d) => d.status === 'Released to Supplier' || d.status === 'Supplier Accepted').length),
      trend: 'Active bidding',
      up: true,
      icon: 'ArrowRight',
      color: 'teal',
    },
    {
      label: 'Accepted by Suppliers',
      value: String(demands.filter((d) => d.status === 'Supplier Accepted' || (d.supplier && d.supplier !== '—')).length),
      trend: 'Contracted jobs',
      up: true,
      icon: 'CheckCircle2',
      color: 'teal',
    },
    {
      label: 'In Progress',
      value: String(demands.filter((d) => d.status === 'In Progress' || d.supplyStage?.includes('Progress') || d.supplyStage === 'Dispatched').length),
      trend: 'Procurement & delivery',
      up: false,
      icon: 'Activity',
      color: 'blue',
    },
    {
      label: 'Completed',
      value: String(demands.filter((d) => d.status === 'Completed').length),
      trend: 'Installed & commissioned',
      up: true,
      icon: 'Check',
      color: 'green',
    },
  ];

  return (
    <SolcareContext.Provider
      value={{
        demands,
        facilities,
        suppliers,
        notifications,
        stats,
        registerDemand,
        updateDemand,
        deleteDemand,
        completeAssessment,
        assignSupplier,
        updateSupplyStage,
        addNotification,
        // Centralized GIS Simulation exports
        gisFacilities,
        gisEquipment,
        gisRequests,
        gisIssues,
        activeFacilityId,
        activeFacility,
        setActiveFacilityId,
        submitEquipmentRequest,
        submitIssueReport,
        updateGisRequestStatus,
        updateGisIssueStatus,
        updateEquipmentCondition,
        resetGisDemoData,
      }}
    >
      {children}
    </SolcareContext.Provider>
  );
}

export function useSolcare() {
  const context = useContext(SolcareContext);
  if (!context) {
    throw new Error('useSolcare must be used within a SolcareProvider');
  }
  return context;
}
