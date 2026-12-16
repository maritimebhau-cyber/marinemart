export interface MarineCategory {
  name: string;
  bigImage: string;
  smallImages: string[];
  services: string[];
}

export function toCategorySlug(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const marineCategories: MarineCategory[] = [
  {
    "name": "Shipbuilding & Ship Yard",
    "bigImage": "/images/categories/cat-0-0.jpg",
    "smallImages": [
      "/images/categories/cat-0-1.jpg",
      "/images/categories/cat-0-2.jpg",
      "/images/categories/cat-0-3.jpg"
    ],
    "services": [
      "New vessel construction",
      "Sea going vessels",
      "Ferries",
      "Shipbuilding materials & semi-finished goods",
      "Ship fittings & marine equipment",
      "Steel fabrication & hull construction",
      "Vessel conversion & lengthening",
      "Modular ship construction"
    ]
  },
  {
    "name": "Dry Docking",
    "bigImage": "/images/categories/cat-1-0.jpg",
    "smallImages": [
      "/images/categories/cat-1-1.jpg",
      "/images/categories/cat-1-2.jpg",
      "/images/categories/cat-1-3.jpg"
    ],
    "services": [
      "Hull repairs, blasting & painting",
      "Propeller repair & shaft alignment",
      "Rudder & steering gear repair",
      "Tank cleaning & coating",
      "Mechanical, electrical & hydraulic repairs",
      "Emergency afloat repair teams",
      "Scrubber installation",
      "Ballast water system retrofits"
    ]
  },
  {
    "name": "Ship Sale & Purchase",
    "bigImage": "/images/categories/cat-2-0.jpg",
    "smallImages": [
      "/images/categories/cat-2-1.jpg",
      "/images/categories/cat-2-2.jpg",
      "/images/categories/cat-2-3.jpg"
    ],
    "services": [
      "Buying & selling of vessels",
      "Newbuilding contracting",
      "Demolition sales",
      "Market valuation & inspections",
      "Contract negotiation & documentation",
      "Pre-purchase inspections"
    ]
  },
  {
    "name": "Ship Agency Services",
    "bigImage": "/images/categories/cat-3-0.jpg",
    "smallImages": [
      "/images/categories/cat-3-1.jpg",
      "/images/categories/cat-3-2.jpg",
      "/images/categories/cat-3-3.jpg"
    ],
    "services": [
      "Port agency",
      "Owner's protective agency (OPA)",
      "Charterer's agent",
      "Husbandry services (crew change, stores, provisions)",
      "Port authority & customs coordination",
      "Vessel documentation & clearance"
    ]
  },
  {
    "name": "Stevedoring & Cargo Handling",
    "bigImage": "/images/categories/cat-4-0.jpg",
    "smallImages": [
      "/images/categories/cat-4-1.jpg",
      "/images/categories/cat-4-2.jpg",
      "/images/categories/cat-4-3.jpg"
    ],
    "services": [
      "Cargo loading & unloading",
      "Container handling",
      "Breakbulk & project cargo",
      "Bulk cargo (coal, grain, ore)",
      "Liquid cargo operations",
      "Cargo lashing & securing",
      "Terminal operations"
    ]
  },
  {
    "name": "Port & Terminal Services",
    "bigImage": "/images/categories/cat-5-0.jpg",
    "smallImages": [
      "/images/categories/cat-5-1.jpg",
      "/images/categories/cat-5-2.jpg",
      "/images/categories/cat-5-3.jpg"
    ],
    "services": [
      "Berthing & docking",
      "Pilotage & towage (tugboats)",
      "Terminal operations",
      "Port logistics & supply chain",
      "Storage & warehousing",
      "Port safety & security"
    ]
  },
  {
    "name": "Ship Management & Operations",
    "bigImage": "/images/categories/cat-6-0.jpg",
    "smallImages": [
      "/images/categories/cat-6-1.jpg",
      "/images/categories/cat-6-2.jpg",
      "/images/categories/cat-6-3.jpg"
    ],
    "services": [
      "Technical management",
      "Crew management",
      "Commercial management",
      "Ship maintenance & procurement",
      "Vessel inspections",
      "Safety & quality (ISM, ISPS)",
      "Vessel tracking & monitoring",
      "Ship husbandry"
    ]
  },
  {
    "name": "Marine Engineering & Repair",
    "bigImage": "/images/categories/cat-7-0.jpg",
    "smallImages": [
      "/images/categories/cat-7-1.jpg",
      "/images/categories/cat-7-2.jpg",
      "/images/categories/cat-7-3.jpg"
    ],
    "services": [
      "Afloat repairs",
      "Engine diagnosis & overhaul",
      "Hull cleaning & underwater surveys",
      "Dry docking",
      "Navigation equipment servicing",
      "Electrical systems servicing",
      "Marine surveying & classification",
      "Ship repair & maintenance",
      "Vibration & condition monitoring",
      "Hull & tank inspections"
    ]
  },
  {
    "name": "Marine Supply",
    "bigImage": "/images/categories/cat-8-0.jpg",
    "smallImages": [
      "/images/categories/cat-8-1.jpg",
      "/images/categories/cat-8-2.jpg",
      "/images/categories/cat-8-3.jpg"
    ],
    "services": [
      "Bunkering fuel & lubricants",
      "Ship chandler (vegetables, bond stores)",
      "Provisions (fresh, frozen, dry)",
      "Bonded, cabin, deck & engine stores",
      "Fresh water supply",
      "Spare parts sourcing & logistics",
      "Customs clearance for spares",
      "Reefer services",
      "Ship stores supply"
    ]
  },
  {
    "name": "Offshore, Oil & Gas",
    "bigImage": "/images/categories/cat-9-0.jpg",
    "smallImages": [
      "/images/categories/cat-9-1.jpg",
      "/images/categories/cat-9-2.jpg",
      "/images/categories/cat-9-3.jpg"
    ],
    "services": [
      "Offshore supply vessels (OSV)",
      "Crew boats & barges",
      "Subsea services (ROV, diving)",
      "Offshore construction support",
      "Oil spill response",
      "Subsea engineering",
      "Landing craft services",
      "Rig towing & positioning"
    ]
  },
  {
    "name": "Marine Safety & Compliance",
    "bigImage": "/images/categories/cat-10-0.jpg",
    "smallImages": [
      "/images/categories/cat-10-1.jpg",
      "/images/categories/cat-10-2.jpg",
      "/images/categories/cat-10-3.jpg"
    ],
    "services": [
      "LSA inspection (lifeboats, rafts, jackets)",
      "FFA inspection & servicing",
      "Fire safety system installation",
      "Marine risk assessment",
      "GMDSS compliance",
      "Audits (ISM, ISPS, MLC)",
      "Safety training (STCW)",
      "Certification & regulatory consulting",
      "Gas detector calibration"
    ]
  },
  {
    "name": "Marine Environmental Services",
    "bigImage": "/images/categories/cat-11-0.jpg",
    "smallImages": [
      "/images/categories/cat-11-1.jpg",
      "/images/categories/cat-11-2.jpg",
      "/images/categories/cat-11-3.jpg"
    ],
    "services": [
      "Waste, sludge, bilge & garbage removal",
      "Ballast water treatment",
      "Pollution control",
      "Oil spill prevention & cleanup",
      "Environmental audits (MARPOL)",
      "Carbon emission audits",
      "Scrubber residue management",
      "Salvage & wreck removal",
      "Environmental monitoring",
      "Emission & performance monitoring"
    ]
  },
  {
    "name": "Maritime Consultancy",
    "bigImage": "/images/categories/cat-12-0.jpg",
    "smallImages": [
      "/images/categories/cat-12-1.jpg",
      "/images/categories/cat-12-2.jpg",
      "/images/categories/cat-12-3.jpg"
    ],
    "services": [
      "Naval architecture & ship design",
      "Technical consultancy",
      "Project management & planning",
      "Market analysis & commercial studies",
      "Port development consultancy",
      "Pre-purchase inspection",
      "Feasibility studies",
      "Legal & insurance consultancy"
    ]
  },
  {
    "name": "Marine Insurance",
    "bigImage": "/images/categories/cat-13-0.jpg",
    "smallImages": [
      "/images/categories/cat-13-1.jpg",
      "/images/categories/cat-13-2.jpg",
      "/images/categories/cat-13-3.jpg"
    ],
    "services": [
      "Hull & machinery insurance",
      "P&I assistance",
      "Cargo insurance",
      "Claims handling & management",
      "War risk cover",
      "Freight, demurrage & defence"
    ]
  },
  {
    "name": "Maritime Legal Services",
    "bigImage": "/images/categories/cat-14-0.jpg",
    "smallImages": [
      "/images/categories/cat-14-1.jpg",
      "/images/categories/cat-14-2.jpg",
      "/images/categories/cat-14-3.jpg"
    ],
    "services": [
      "Maritime law & arbitration",
      "Dispute resolution",
      "Charter party disputes",
      "Collision & grounding support",
      "Ship arrest & release",
      "Cargo claims"
    ]
  },
  {
    "name": "Maritime Security",
    "bigImage": "/images/categories/cat-15-0.jpg",
    "smallImages": [
      "/images/categories/cat-15-1.jpg",
      "/images/categories/cat-15-2.jpg",
      "/images/categories/cat-15-3.jpg"
    ],
    "services": [
      "Vessel security guards",
      "Anti-piracy escorts",
      "Port facility security (ISPS)",
      "Maritime cybersecurity",
      "Shipboard CCTV",
      "Security risk assessment"
    ]
  },
  {
    "name": "Marine Emergency Services",
    "bigImage": "/images/categories/cat-16-0.jpg",
    "smallImages": [
      "/images/categories/cat-16-1.jpg",
      "/images/categories/cat-16-2.jpg",
      "/images/categories/cat-16-3.jpg"
    ],
    "services": [
      "Emergency towing",
      "Salvage & wreck removal",
      "Oil spill prevention & cleanup",
      "Firefighting at sea",
      "Medical evacuation",
      "Emergency diving"
    ]
  },
  {
    "name": "Ship Chartering",
    "bigImage": "/images/categories/cat-17-0.jpg",
    "smallImages": [
      "/images/categories/cat-17-1.jpg",
      "/images/categories/cat-17-2.jpg",
      "/images/categories/cat-17-3.jpg"
    ],
    "services": [
      "Time charter",
      "Voyage charter",
      "Bareboat charter",
      "Contract of affreightment",
      "Offshore vessel charter",
      "Tug & barge charter"
    ]
  },
  {
    "name": "Ship Broking",
    "bigImage": "/images/categories/cat-18-0.jpg",
    "smallImages": [
      "/images/categories/cat-18-1.jpg",
      "/images/categories/cat-18-2.jpg",
      "/images/categories/cat-18-3.jpg"
    ],
    "services": [
      "Sale & purchase broking",
      "Chartering broking",
      "Newbuilding broking",
      "Demolition broking",
      "Offshore broking",
      "Market research"
    ]
  },
  {
    "name": "Cargo Broking",
    "bigImage": "/images/categories/cat-19-0.jpg",
    "smallImages": [
      "/images/categories/cat-19-1.jpg",
      "/images/categories/cat-19-2.jpg",
      "/images/categories/cat-19-3.jpg"
    ],
    "services": [
      "Bulk cargo broking",
      "Tanker cargo broking",
      "Container slot broking",
      "Project cargo broking",
      "Breakbulk broking",
      "Gas cargo broking"
    ]
  },
  {
    "name": "Maritime Logistics & Supply Chain",
    "bigImage": "/images/categories/cat-20-0.jpg",
    "smallImages": [
      "/images/categories/cat-20-1.jpg",
      "/images/categories/cat-20-2.jpg",
      "/images/categories/cat-20-3.jpg"
    ],
    "services": [
      "Sea freight forwarding",
      "Customs clearance",
      "Multimodal (sea, road, rail)",
      "Coastal shipping",
      "Container leasing & repairs",
      "Cold chain & reefer logistics",
      "Ship spares logistics"
    ]
  },
  {
    "name": "Warehousing & Storage",
    "bigImage": "/images/categories/cat-21-0.jpg",
    "smallImages": [
      "/images/categories/cat-21-1.jpg",
      "/images/categories/cat-21-2.jpg",
      "/images/categories/cat-21-3.jpg"
    ],
    "services": [
      "Bonded warehouses",
      "Temperature-controlled storage",
      "Hazardous cargo storage",
      "Open yard storage",
      "Container freight stations",
      "Tank storage"
    ]
  },
  {
    "name": "Maritime Training",
    "bigImage": "/images/categories/cat-22-0.jpg",
    "smallImages": [
      "/images/categories/cat-22-1.jpg",
      "/images/categories/cat-22-2.jpg",
      "/images/categories/cat-22-3.jpg"
    ],
    "services": [
      "Safety training (STCW, firefighting, survival)",
      "Maritime training institutes",
      "Simulator training",
      "Safety audits & compliance consulting",
      "MCA-approved programmes",
      "Offshore training (BOSIET, HUET)"
    ]
  },
  {
    "name": "Underwater Services",
    "bigImage": "/images/categories/cat-23-0.jpg",
    "smallImages": [
      "/images/categories/cat-23-1.jpg",
      "/images/categories/cat-23-2.jpg",
      "/images/categories/cat-23-3.jpg"
    ],
    "services": [
      "Commercial diving",
      "Diving services",
      "NDT underwater inspection",
      "ROV services",
      "Subsea construction",
      "Pipeline survey & repair",
      "Underwater propeller repair"
    ]
  },
  {
    "name": "Classification Society Services",
    "bigImage": "/images/categories/cat-24-0.jpg",
    "smallImages": [
      "/images/categories/cat-24-1.jpg",
      "/images/categories/cat-24-2.jpg",
      "/images/categories/cat-24-3.jpg"
    ],
    "services": [
      "Classification (rules, plan approval, surveys)",
      "Statutory services (IMO, flag state RO)",
      "Material & equipment type approval",
      "Supplier certification",
      "Advisory & risk consulting",
      "Casualty support",
      "Risk management",
      "Emissions reporting",
      "Green notations & fuel readiness",
      "Digital class & online tools",
      "Training and R&D"
    ]
  },
  {
    "name": "Crewing & Manpower",
    "bigImage": "/images/categories/cat-25-0.jpg",
    "smallImages": [
      "/images/categories/cat-25-1.jpg",
      "/images/categories/cat-25-2.jpg",
      "/images/categories/cat-25-3.jpg"
    ],
    "services": [
      "Certified seafarer recruitment",
      "Offshore crew supply",
      "Technical superintendents",
      "Manning for ports & terminals",
      "Cruise hospitality crew",
      "Riding squads"
    ]
  },
  {
    "name": "Maritime Digital Solutions",
    "bigImage": "/images/categories/cat-26-0.jpg",
    "smallImages": [
      "/images/categories/cat-26-1.jpg",
      "/images/categories/cat-26-2.jpg",
      "/images/categories/cat-26-3.jpg"
    ],
    "services": [
      "Vessel tracking systems",
      "Fleet performance analytics",
      "Digital logbooks & compliance",
      "Port community systems",
      "Maritime ERP integration",
      "Satellite communication"
    ]
  },
  {
    "name": "Maritime Equipment",
    "bigImage": "/images/categories/cat-27-0.jpg",
    "smallImages": [
      "/images/categories/cat-27-1.jpg",
      "/images/categories/cat-27-2.jpg",
      "/images/categories/cat-27-3.jpg"
    ],
    "services": [
      "LSA & FFA equipment",
      "Navigation & communication systems",
      "Anchors, chains & mooring",
      "Marine engines & spares",
      "Deck machinery & hydraulics",
      "Pumps & valves"
    ]
  },
  {
    "name": "Maritime Media",
    "bigImage": "/images/categories/cat-28-0.jpg",
    "smallImages": [
      "/images/categories/cat-28-1.jpg",
      "/images/categories/cat-28-2.jpg",
      "/images/categories/cat-28-3.jpg"
    ],
    "services": [
      "Magazines & newspapers",
      "Trade directories",
      "Industry news platforms",
      "Maritime podcasts",
      "Video channels",
      "Advertising services"
    ]
  },
  {
    "name": "Maritime Publications",
    "bigImage": "/images/categories/cat-29-0.jpg",
    "smallImages": [
      "/images/categories/cat-29-1.jpg",
      "/images/categories/cat-29-2.jpg",
      "/images/categories/cat-29-3.jpg"
    ],
    "services": [
      "Nautical charts",
      "Sailing directions",
      "IMO publications",
      "Technical manuals",
      "Logbooks",
      "Digital publications"
    ]
  },
  {
    "name": "Exhibitions & Conferences",
    "bigImage": "/images/categories/cat-30-0.jpg",
    "smallImages": [
      "/images/categories/cat-30-1.jpg",
      "/images/categories/cat-30-2.jpg",
      "/images/categories/cat-30-3.jpg"
    ],
    "services": [
      "Maritime expos",
      "Shipping conferences",
      "Technical workshops",
      "Trade shows",
      "Stall design",
      "Sponsorships"
    ]
  },
  {
    "name": "Material Supply by IMPA Code",
    "bigImage": "/images/categories/cat-31-0.jpg",
    "smallImages": [
      "/images/categories/cat-31-1.jpg",
      "/images/categories/cat-31-2.jpg",
      "/images/categories/cat-31-3.jpg"
    ],
    "services": [
      "Rope & hawsers",
      "Marine paint",
      "Safety equipment",
      "Cloth & linen",
      "Tableware & galley utensils",
      "Clothing",
      "Rigging & deck items",
      "Painting equipment",
      "Safety protective gear",
      "Hose & couplings",
      "Nautical equipment",
      "Medicine"
    ]
  },
  {
    "name": "Cruise, Yacht, Tourism & Fisheries",
    "bigImage": "/images/categories/cat-32-0.jpg",
    "smallImages": [
      "/images/categories/cat-32-1.jpg",
      "/images/categories/cat-32-2.jpg",
      "/images/categories/cat-32-3.jpg"
    ],
    "services": [
      "Cruise services",
      "Yacht sales & charter",
      "Marina services",
      "Marine tourism",
      "Fishing vessels",
      "Fishing gear"
    ]
  },
  {
    "name": "Dredging & Coastal Engineering",
    "bigImage": "/images/categories/cat-33-0.jpg",
    "smallImages": [
      "/images/categories/cat-33-1.jpg",
      "/images/categories/cat-33-2.jpg",
      "/images/categories/cat-33-3.jpg"
    ],
    "services": [
      "Capital dredging",
      "Maintenance dredging",
      "Beach nourishment",
      "Port basin deepening",
      "Coastal erosion control",
      "Land reclamation"
    ]
  },
  {
    "name": "Maritime Infrastructure & Construction",
    "bigImage": "/images/categories/cat-34-0.jpg",
    "smallImages": [
      "/images/categories/cat-34-1.jpg",
      "/images/categories/cat-34-2.jpg",
      "/images/categories/cat-34-3.jpg"
    ],
    "services": [
      "Jetty construction",
      "Breakwater & seawalls",
      "Floating docks & pontoons",
      "Offshore wind infrastructure",
      "Harbour expansion & design",
      "Marine piling"
    ]
  },
  {
    "name": "Hydrographic & Oceanographic Services",
    "bigImage": "/images/categories/cat-35-0.jpg",
    "smallImages": [
      "/images/categories/cat-35-1.jpg",
      "/images/categories/cat-35-2.jpg",
      "/images/categories/cat-35-3.jpg"
    ],
    "services": [
      "Hydrographic surveys",
      "Bathymetric mapping",
      "Current & tide studies",
      "Seabed sampling",
      "Nautical chart production",
      "Environmental baseline surveys"
    ]
  },
  {
    "name": "Navigation & Marine Electronics",
    "bigImage": "/images/categories/cat-36-0.jpg",
    "smallImages": [
      "/images/categories/cat-36-1.jpg",
      "/images/categories/cat-36-2.jpg",
      "/images/categories/cat-36-3.jpg"
    ],
    "services": [
      "RADAR/ARPA installation",
      "ECDIS installation & checks",
      "AIS, VDR, EPIRB, SART servicing",
      "VSAT & Inmarsat",
      "Integrated bridge systems",
      "Gyro & autopilot servicing"
    ]
  },
  {
    "name": "Maritime Research & Academia",
    "bigImage": "/images/categories/cat-37-0.jpg",
    "smallImages": [
      "/images/categories/cat-37-1.jpg",
      "/images/categories/cat-37-2.jpg",
      "/images/categories/cat-37-3.jpg"
    ],
    "services": [
      "Research support vessels",
      "Oceanographic equipment deployment",
      "University partnerships",
      "Research chartering",
      "Marine data analysis",
      "Internships & fellowships"
    ]
  },
  {
    "name": "Flag State & Registry",
    "bigImage": "/images/categories/cat-38-0.jpg",
    "smallImages": [
      "/images/categories/cat-38-1.jpg",
      "/images/categories/cat-38-2.jpg",
      "/images/categories/cat-38-3.jpg"
    ],
    "services": [
      "Ship registration (open & closed)",
      "Bareboat charter registration",
      "Tonnage measurement",
      "Flag state inspections",
      "Seafarer documents & endorsements",
      "Minimum safe manning certificates"
    ]
  },
  {
    "name": "Marine Medical Services",
    "bigImage": "/images/categories/cat-39-0.jpg",
    "smallImages": [
      "/images/categories/cat-39-1.jpg",
      "/images/categories/cat-39-2.jpg",
      "/images/categories/cat-39-3.jpg"
    ],
    "services": [
      "Seafarer medical exams",
      "Telemedical assistance",
      "Ship medicine chest supply",
      "Medical evacuation",
      "Drug & alcohol testing",
      "Vaccinations"
    ]
  },
  {
    "name": "Maritime Finance",
    "bigImage": "/images/categories/cat-40-0.jpg",
    "smallImages": [
      "/images/categories/cat-40-1.jpg",
      "/images/categories/cat-40-2.jpg",
      "/images/categories/cat-40-3.jpg"
    ],
    "services": [
      "Ship finance & loans",
      "Leasing",
      "Trade finance",
      "Marine investment advisory",
      "Escrow & payments",
      "Currency services"
    ]
  }
];
