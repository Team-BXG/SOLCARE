// Centralized demonstration dataset and constants for SolCare GIS Monitoring.
// All facility records, equipment items, requests, and issues are clearly marked SAMPLE/DEMO data.
// Geographic references match real Amhara woredas from amharaWoredaCentroids.js (exact GID_3 & lon/lat).

export const EQUIPMENT_CONDITIONS = [
  'Functional',
  'Partially Functional',
  'Non-functional',
  'Abandoned',
];

export const CONDITION_META = {
  Functional: {
    key: 'functional',
    label: 'Functional',
    shortLabel: 'Functional',
    bannerLabel: 'SYSTEM FULLY OPERATIONAL',
    color: '#10b981',
    darkText: '#065f46',
    bg: '#ecfdf5',
    border: '#a7f3d0',
    severity: 1,
  },
  'Partially Functional': {
    key: 'partially-functional',
    label: 'Partially Functional',
    shortLabel: 'Partially Functional',
    bannerLabel: 'PARTIALLY FUNCTIONAL',
    color: '#eab308',
    darkText: '#854d0e',
    bg: '#fefce8',
    border: '#fde047',
    severity: 2,
  },
  Abandoned: {
    key: 'abandoned',
    label: 'Abandoned',
    shortLabel: 'Abandoned',
    bannerLabel: 'ABANDONED / NO LONGER EXISTS',
    color: '#f97316',
    darkText: '#9a3412',
    bg: '#fff7ed',
    border: '#fdba74',
    severity: 3,
  },
  'Non-functional': {
    key: 'non-functional',
    label: 'Non-functional',
    shortLabel: 'Non-functional',
    bannerLabel: 'NON-FUNCTIONAL — ACTION REQUIRED',
    color: '#f43f5e',
    darkText: '#9f1239',
    bg: '#fff1f2',
    border: '#fda4af',
    severity: 4,
  },
};

export function getConditionMeta(condition) {
  return CONDITION_META[condition] || CONDITION_META.Functional;
}

export function getWorstCondition(equipmentList = []) {
  if (!equipmentList.length) return null;
  return equipmentList.reduce((worst, item) => {
    const curSev = getConditionMeta(item.condition).severity;
    const worstSev = worst ? getConditionMeta(worst).severity : 0;
    return curSev > worstSev ? item.condition : worst;
  }, null);
}

// Workflow statuses for equipment requests & maintenance issues (DISTINCT from equipment condition)
export const WORKFLOW_STATUSES = ['Pending', 'Approved', 'In Progress', 'Resolved'];

export const WORKFLOW_STATUS_META = {
  Pending: { bg: '#fef3c7', color: '#92400e', border: '#fde68a' },
  Approved: { bg: '#dbeafe', color: '#1e40af', border: '#bfdbfe' },
  'In Progress': { bg: '#e0f2fe', color: '#0369a1', border: '#bae6fd' },
  Resolved: { bg: '#d1fae5', color: '#065f46', border: '#a7f3d0' },
};

export const PRIORITY_LEVELS = ['Low', 'Medium', 'High', 'Critical'];

export const PRIORITY_META = {
  Low: { bg: '#f1f5f9', color: '#475569' },
  Medium: { bg: '#dbeafe', color: '#1d4ed8' },
  High: { bg: '#fef3c7', color: '#b45309' },
  Critical: { bg: '#fee2e2', color: '#b91c1c' },
};

export const EQUIPMENT_CATEGORIES = [
  'Solar PV Panels',
  'Solar Inverter',
  'Battery Bank / Storage',
  'Charge Controller',
  'Cold-Chain Solar Refrigerator',
  'Solar Water Pump',
  'Mounting & Wiring Kit',
  'Complete Hybrid Solar Package',
];

export const ISSUE_CATEGORIES = [
  'Inverter Failure',
  'Battery Degradation',
  'PV Panel Damage',
  'Charge Controller Fault',
  'Wiring / Electrical Fault',
  'Cold-Chain Cooling Loss',
  'Decommissioned / Missing',
  'Other Technical Issue',
];

export const INITIAL_GIS_FACILITIES = [
  {
    id: 'FAC-AMH-001',
    slotLabel: 'Facility A',
    name: 'Bahir Dar Felege Demo Hospital',
    type: 'Referral Hospital',
    region: 'Amhara',
    zone: 'BahirDarSpecialZone',
    zoneLabel: 'Bahir Dar Special Zone',
    woreda: 'BahirDar',
    woredaLabel: 'Bahir Dar',
    gid3: 'ETH.3.3.1_1',
    cc3: '031101',
    contactPerson: 'Dr. Dawit Mekonnen (Demo)',
    phone: '+251-58-220-0001',
    email: 'demo.bahirdar@solcare.example',
    bedCapacity: '320',
    criticalDepartments: 'ICU, Operating Room, Maternity, Laboratory, Cold Chain',
    energyInfrastructure: 'Grid tie with diesel backup and rooftop solar hybrid PV (sample record).',
    isDemo: true,
  },
  {
    id: 'FAC-AMH-002',
    slotLabel: 'Facility B',
    name: 'Gondar Zuria Demo Health Center',
    type: 'Health Center',
    region: 'Amhara',
    zone: 'SemenGondar',
    zoneLabel: 'Semen Gondar',
    woreda: 'GonderZuria',
    woredaLabel: 'Gonder Zuria',
    gid3: 'ETH.3.10.9_1',
    cc3: '030110',
    contactPerson: 'Sr. Meron Alemu (Demo)',
    phone: '+251-58-114-0002',
    email: 'demo.gondarzuria@solcare.example',
    bedCapacity: '65',
    criticalDepartments: 'Maternal Ward, Vaccine Cold Chain, Laboratory, Emergency',
    energyInfrastructure: 'Intermittent utility line with standalone solar PV + battery backup (sample record).',
    isDemo: true,
  },
  {
    id: 'FAC-AMH-003',
    slotLabel: 'Facility C',
    name: 'Dessie Zuria Demo General Hospital',
    type: 'General Hospital',
    region: 'Amhara',
    zone: 'DebubWollo',
    zoneLabel: 'Debub Wollo',
    woreda: 'DessieZuria',
    woredaLabel: 'Dessie Zuria',
    gid3: 'ETH.3.5.4_1',
    cc3: '030409',
    contactPerson: 'Eng. Yonas Girma (Demo)',
    phone: '+251-33-111-0003',
    email: 'demo.dessiezuria@solcare.example',
    bedCapacity: '210',
    criticalDepartments: 'Emergency Ward, Operating Theatre, Pharmacy Cold Chain, Lab',
    energyInfrastructure: 'Mixed solar PV array with legacy storage requiring rehabilitation (sample record).',
    isDemo: true,
  },
];

export const INITIAL_GIS_EQUIPMENT = [
  // Facility A — Bahir Dar (all Functional -> Green marker on map)
  {
    id: 'EQ-BD-001',
    facilityId: 'FAC-AMH-001',
    woredaGid3: 'ETH.3.3.1_1',
    category: 'Solar PV Panels',
    name: 'Rooftop PV Array 60 kWp (Demo)',
    model: 'Mono-PERC 550W × 109',
    quantity: 109,
    condition: 'Functional',
    installedDate: '2024-03-14',
    lastInspected: '2026-11-12',
    supplier: 'SunGrid Ethiopia (Sample)',
    notes: 'Operating at 96% rated daytime output. Sample data.',
    isDemo: true,
  },
  {
    id: 'EQ-BD-002',
    facilityId: 'FAC-AMH-001',
    woredaGid3: 'ETH.3.3.1_1',
    category: 'Battery Bank / Storage',
    name: 'LiFePO4 Battery Bank 96 kWh (Demo)',
    model: 'RackPack LFP-48V',
    quantity: 2,
    condition: 'Functional',
    installedDate: '2024-03-18',
    lastInspected: '2026-11-12',
    supplier: 'SunGrid Ethiopia (Sample)',
    notes: 'Full ICU night autonomy verified. Sample data.',
    isDemo: true,
  },
  {
    id: 'EQ-BD-003',
    facilityId: 'FAC-AMH-001',
    woredaGid3: 'ETH.3.3.1_1',
    category: 'Solar Inverter',
    name: 'Hybrid Inverter Unit 50 kW (Demo)',
    model: 'TriPhase HYB-50',
    quantity: 1,
    condition: 'Functional',
    installedDate: '2024-03-18',
    lastInspected: '2026-11-18',
    supplier: 'SunGrid Ethiopia (Sample)',
    notes: 'No fault codes logged. Sample data.',
    isDemo: true,
  },

  // Facility B — Gonder Zuria (2 Functional, 1 Partially Functional -> Yellow marker on map)
  // Ready for TEST 2: reporting the inverter Non-functional turns Gonder Zuria marker Red/Pink!
  {
    id: 'EQ-GZ-001',
    facilityId: 'FAC-AMH-002',
    woredaGid3: 'ETH.3.10.9_1',
    category: 'Solar PV Panels',
    name: 'Clinic Roof PV Array 18 kWp (Demo)',
    model: 'Poly-Si 450W × 40',
    quantity: 40,
    condition: 'Functional',
    installedDate: '2023-08-09',
    lastInspected: '2026-10-28',
    supplier: 'Bright Solar PLC (Sample)',
    notes: 'Panels cleaned and producing steady load. Sample data.',
    isDemo: true,
  },
  {
    id: 'EQ-GZ-002',
    facilityId: 'FAC-AMH-002',
    woredaGid3: 'ETH.3.10.9_1',
    category: 'Solar Inverter',
    name: 'Primary Solar Inverter 15 kW (Demo)',
    model: 'VoltMax OffGrid-15',
    quantity: 1,
    condition: 'Partially Functional',
    installedDate: '2023-08-10',
    lastInspected: '2026-11-29',
    supplier: 'Bright Solar PLC (Sample)',
    notes: 'Intermittent voltage trips during peak evening draw. Sample data.',
    isDemo: true,
  },
  {
    id: 'EQ-GZ-003',
    facilityId: 'FAC-AMH-002',
    woredaGid3: 'ETH.3.10.9_1',
    category: 'Cold-Chain Solar Refrigerator',
    name: 'Vaccine Cold-Chain Fridge Unit (Demo)',
    model: 'SolarChill SDD-120',
    quantity: 2,
    condition: 'Functional',
    installedDate: '2024-01-20',
    lastInspected: '2026-11-20',
    supplier: 'GreenRay Energy (Sample)',
    notes: 'Holding steady at 4°C. Sample data.',
    isDemo: true,
  },

  // Facility C — Dessie Zuria (1 Functional, 1 Non-functional, 1 Abandoned -> Red/Pink marker)
  // Demonstrates Non-functional & Abandoned conditions across the platform!
  {
    id: 'EQ-DZ-001',
    facilityId: 'FAC-AMH-003',
    woredaGid3: 'ETH.3.5.4_1',
    category: 'Solar PV Panels',
    name: 'Emergency Wing PV Array 25 kWp (Demo)',
    model: 'Mono-PERC 500W × 50',
    quantity: 50,
    condition: 'Functional',
    installedDate: '2023-05-11',
    lastInspected: '2026-10-15',
    supplier: 'Ethiopian Solar Works (Sample)',
    notes: 'Daytime generation nominal. Sample data.',
    isDemo: true,
  },
  {
    id: 'EQ-DZ-002',
    facilityId: 'FAC-AMH-003',
    woredaGid3: 'ETH.3.5.4_1',
    category: 'Battery Bank / Storage',
    name: 'Emergency Storage Bank 48 kWh (Demo)',
    model: 'DeepCycle AGM-48V',
    quantity: 1,
    condition: 'Non-functional',
    installedDate: '2021-11-04',
    lastInspected: '2026-12-01',
    supplier: 'Ethiopian Solar Works (Sample)',
    notes: 'Cell strings failed load test; cannot hold night charge. Sample data.',
    isDemo: true,
  },
  {
    id: 'EQ-DZ-003',
    facilityId: 'FAC-AMH-003',
    woredaGid3: 'ETH.3.5.4_1',
    category: 'Solar Water Pump',
    name: 'Legacy DC Borehole Pump (Demo)',
    model: 'AquaSun DC-2.2',
    quantity: 1,
    condition: 'Abandoned',
    installedDate: '2018-06-22',
    lastInspected: '2026-09-10',
    supplier: 'Legacy Donor Program (Sample)',
    notes: 'Decommissioned after borehole relocation; hardware removed. Sample data.',
    isDemo: true,
  },
];

export const INITIAL_GIS_REQUESTS = [
  {
    id: 'REQ-GIS-1001',
    facilityId: 'FAC-AMH-001',
    woredaGid3: 'ETH.3.3.1_1',
    category: 'Cold-Chain Solar Refrigerator',
    equipmentName: 'Solar Blood Bank Refrigerator 200L (Demo)',
    quantity: 1,
    reason: 'Expand emergency blood storage backup capacity for surgical wing.',
    priority: 'High',
    notes: 'Requires WHO PQS compliant unit. Sample demonstration request.',
    status: 'Approved',
    submittedDate: '2026-11-18',
    updatedDate: '2026-11-24',
    isDemo: true,
  },
  {
    id: 'REQ-GIS-1002',
    facilityId: 'FAC-AMH-003',
    woredaGid3: 'ETH.3.5.4_1',
    category: 'Battery Bank / Storage',
    equipmentName: 'LiFePO4 Replacement Bank 60 kWh (Demo)',
    quantity: 1,
    reason: 'Replace failed AGM emergency storage bank causing overnight outages.',
    priority: 'Critical',
    notes: 'Urgent replacement needed before rainy season. Sample demonstration request.',
    status: 'Pending',
    submittedDate: '2026-12-02',
    updatedDate: '2026-12-02',
    isDemo: true,
  },
];

export const INITIAL_GIS_ISSUES = [
  {
    id: 'ISS-GIS-2001',
    facilityId: 'FAC-AMH-002',
    woredaGid3: 'ETH.3.10.9_1',
    equipmentId: 'EQ-GZ-002',
    equipmentName: 'Primary Solar Inverter 15 kW (Demo)',
    category: 'Solar Inverter',
    equipmentCondition: 'Partially Functional',
    issueCategory: 'Inverter Failure',
    description: 'Output drops intermittently during evening peak load; displays over-temp warning code E07. Sample report.',
    reportedDate: '2026-11-29',
    priority: 'High',
    issueStatus: 'Pending',
    updatedDate: '2026-11-29',
    isDemo: true,
  },
  {
    id: 'ISS-GIS-2002',
    facilityId: 'FAC-AMH-003',
    woredaGid3: 'ETH.3.5.4_1',
    equipmentId: 'EQ-DZ-002',
    equipmentName: 'Emergency Storage Bank 48 kWh (Demo)',
    category: 'Battery Bank / Storage',
    equipmentCondition: 'Non-functional',
    issueCategory: 'Battery Degradation',
    description: 'Bank loses charge within 35 minutes after sunset; multiple swollen cells isolated for safety. Sample report.',
    reportedDate: '2026-12-01',
    priority: 'Critical',
    issueStatus: 'In Progress',
    updatedDate: '2026-12-04',
    isDemo: true,
  },
];

export function getInitialGisDemoData() {
  return {
    facilities: INITIAL_GIS_FACILITIES.map((f) => ({ ...f })),
    equipment: INITIAL_GIS_EQUIPMENT.map((e) => ({ ...e })),
    requests: INITIAL_GIS_REQUESTS.map((r) => ({ ...r })),
    issues: INITIAL_GIS_ISSUES.map((i) => ({ ...i })),
    activeFacilityId: 'FAC-AMH-001',
  };
}
