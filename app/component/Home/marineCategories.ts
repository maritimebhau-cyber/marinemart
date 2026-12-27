export interface MarineCategory {
  name: string;
  description?: string;
  image: string;
  services: string[];
}

export type EditableCategory = MarineCategory & {
  id: string;
  relatedIds?: string[];
  mediaType: 'image' | 'video';
  video?: string;
};

export interface MaritimeContent {
  heading: string;
  revision: string;
  categories: EditableCategory[];
}

export const categoryUploadLimit = 512 * 1024 * 1024;
// Leave room for the form fields under Vercel's default request body limit.
export const categoryInlineLimit = 4 * 1024 * 1024;
export const categoryMediaTypes = {
  image: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  video: ['video/mp4', 'video/webm'],
};

export function categoryHref(id: string, service?: string) {
  return `/categories/${encodeURIComponent(id)}` + (service ? `?service=${encodeURIComponent(service)}` : '');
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
    "description": "Find shipyards for new vessels, hull fabrication and conversions. Share the vessel type, dimensions and delivery date to compare proposals.",
    "image": "/images/categories/cat-0-0.jpg",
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
    "description": "Compare yards for hull work, machinery repairs and retrofits. Include your vessel’s dimensions, preferred port and docking window.",
    "image": "/images/categories/cat-1-0.jpg",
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
    "name": "Marine Engineering & Repair",
    "description": "Find repair teams for your vessel’s engines, electrical systems and hull. Describe the fault and tell suppliers when they can come aboard.",
    "image": "/images/categories/cat-7-0.jpg",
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
    "name": "Underwater Services",
    "description": "Arrange commercial diving, underwater inspections and subsea repairs. Share the work location, water depth and access window.",
    "image": "/images/categories/cat-23-0.jpg",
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
    "name": "Marine Supply",
    "description": "Source provisions, fuel, fresh water and spare parts. Send your supply list with the delivery port and vessel arrival time.",
    "image": "/images/categories/cat-8-0.jpg",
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
    "name": "Maritime Equipment",
    "description": "Compare suppliers for deck machinery, marine engines, pumps and safety equipment. Include model numbers and quantities for a closer match.",
    "image": "/images/categories/cat-27-0.jpg",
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
    "name": "Navigation & Marine Electronics",
    "description": "Find technicians for bridge equipment, radar and communications. Share the make, model and service port with your request.",
    "image": "/images/categories/cat-36-0.jpg",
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
    "name": "Maritime Digital Solutions",
    "description": "Compare fleet tracking, digital logbooks and analytics tools. Describe your fleet and the systems you already use.",
    "image": "/images/categories/cat-26-0.jpg",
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
    "name": "Maritime Consultancy",
    "description": "Find advisers for vessel design, inspections and maritime projects. Outline your goals and the deliverables you need.",
    "image": "/images/categories/cat-12-0.jpg",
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
    "name": "Material Supply by IMPA Code",
    "description": "Source ship stores by IMPA code. Include the item codes, quantities, units and delivery port in your request.",
    "image": "/images/categories/cat-31-0.jpg",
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
    "name": "Marine Environmental Services",
    "description": "Arrange waste collection, emissions monitoring and pollution control services. Share the port and the scope of work.",
    "image": "/images/categories/cat-11-0.jpg",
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
    "name": "Marine Medical Services",
    "description": "Find providers for crew medical exams, shipboard medical supplies and telemedicine. Request availability for your port and dates.",
    "image": "/images/categories/cat-39-0.jpg",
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
    "name": "Ship Sale & Purchase",
    "description": "Compare vessels, arrange inspections and find support for sale and purchase agreements. Include the vessel type and specifications.",
    "image": "/images/categories/cat-2-0.jpg",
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
    "name": "Ship Management & Operations",
    "description": "Find technical, crew and commercial management services. Share the size of your fleet and the operations you need covered.",
    "image": "/images/categories/cat-6-0.jpg",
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
    "name": "Ship Agency Services",
    "description": "Arrange port calls, clearance, crew changes and husbandry services. Include the port, expected arrival and departure.",
    "image": "/images/categories/cat-3-0.jpg",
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
    "name": "Cargo Broking",
    "description": "Connect with brokers for bulk, tanker, container and project cargo. Specify the commodity, volume and loading window.",
    "image": "/images/categories/cat-19-0.jpg",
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
    "name": "Ship Broking",
    "description": "Compare brokers for ship sale and purchase, chartering, newbuilding and demolition. Share your requirements to get quotes from multiple suppliers.",
    "image": "/images/categories/cat-18-0.jpg",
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
    "name": "Ship Chartering",
    "description": "Compare time, voyage and bareboat charters. Share the route, cargo and dates to find a suitable vessel.",
    "image": "/images/categories/cat-17-0.jpg",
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
    "name": "Classification Society Services",
    "description": "Find services for vessel surveys, plan approval and equipment certification. Specify your vessel class and the work required.",
    "image": "/images/categories/cat-24-0.jpg",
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
    "description": "Find seafarers, technical staff and offshore crews. Include the roles, certificates, joining port and contract dates.",
    "image": "/images/categories/cat-25-0.jpg",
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
    "name": "Maritime Legal Services",
    "description": "Find maritime legal support for charter disputes, cargo claims and vessel transactions. Describe the type of matter and jurisdiction.",
    "image": "/images/categories/cat-14-0.jpg",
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
    "name": "Marine Insurance",
    "description": "Compare cover for vessels, machinery and cargo, or find claims support. Specify the type of cover and trading area.",
    "image": "/images/categories/cat-13-0.jpg",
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
    "name": "Flag State & Registry",
    "description": "Find support for vessel registration, flag inspections and seafarer documentation. Include the vessel type and intended flag.",
    "image": "/images/categories/cat-38-0.jpg",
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
    "name": "Maritime Security",
    "description": "Compare vessel and port security services, from access control to risk assessments. Specify the trading area and scope of work.",
    "image": "/images/categories/cat-15-0.jpg",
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
    "name": "Port & Terminal Services",
    "description": "Plan a port call with providers of berthing, pilotage, towage and terminal services. Share the port and vessel particulars.",
    "image": "/images/categories/cat-5-0.jpg",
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
    "name": "Stevedoring & Cargo Handling",
    "description": "Arrange loading, unloading and cargo securing. Include the cargo type, dimensions, weight and handling port.",
    "image": "/images/categories/cat-4-0.jpg",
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
    "name": "Maritime Logistics & Supply Chain",
    "description": "Compare freight forwarding, customs clearance and multimodal transport. Share the route, cargo details and delivery deadline.",
    "image": "/images/categories/cat-20-0.jpg",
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
    "description": "Find bonded, refrigerated and open storage near your port. Include the cargo type, space needed and storage period.",
    "image": "/images/categories/cat-21-0.jpg",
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
    "name": "Marine Surveying & Inspection",
    "description": "Book independent surveys of vessels, cargo and equipment. Tell surveyors the inspection location and the report you need.",
    "image": "/images/categories/cat-41-0.jpg",
    "services": [
      "Pre-purchase and valuation surveys",
      "Condition surveys",
      "Cargo and draft surveys",
      "On-hire and off-hire surveys",
      "Damage and claims surveys",
      "Hull and tank inspections"
    ]
  },
  {
    "name": "Maritime Finance",
    "description": "Find providers for vessel loans, leasing, trade finance and payment services. Describe the asset and the type of financing you need.",
    "image": "/images/categories/cat-40-0.jpg",
    "services": [
      "Ship finance and vessel loans",
      "Vessel leasing (sale and leaseback)",
      "Trade and cargo finance",
      "Marine working capital and invoice financing",
      "Payment and escrow services"
    ]
  },
  {
    "name": "Offshore, Oil & Gas",
    "description": "Source offshore support vessels, subsea teams and construction support. Share the operating area and project schedule.",
    "image": "/images/categories/cat-9-0.jpg",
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
    "name": "Marine Emergency Services",
    "description": "Find providers for salvage, towing and spill response planning. For immediate danger, contact the local maritime rescue authority.",
    "image": "/images/categories/cat-16-0.jpg",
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
    "name": "Marine Safety & Compliance",
    "description": "Arrange equipment servicing, inspections and audits. Share your vessel type, required certificates and next port call.",
    "image": "/images/categories/cat-10-0.jpg",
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
    "name": "Maritime Infrastructure & Construction",
    "description": "Find teams for jetties, seawalls, floating docks and harbour works. Share the project location and scope of construction.",
    "image": "/images/categories/cat-34-0.jpg",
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
    "name": "Dredging & Coastal Engineering",
    "description": "Compare contractors for dredging, coastal protection and reclamation. Include the site, target depth and estimated volume.",
    "image": "/images/categories/cat-33-0.jpg",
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
    "name": "Cruise, Yacht, Tourism & Fisheries",
    "description": "Explore yacht charters, marina services, cruise support and fishing equipment. Tell providers your destination and dates.",
    "image": "/images/categories/cat-32-0.jpg",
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
    "name": "Exhibitions & Conferences",
    "description": "Discover maritime trade shows, conferences and technical workshops. Ask about attendance, exhibition space and sponsorship.",
    "image": "/images/categories/cat-30-0.jpg",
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
    "name": "Maritime Media",
    "description": "Find trade publications, news platforms and advertising partners. Share your target audience, format and campaign dates.",
    "image": "/images/categories/cat-28-0.jpg",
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
    "description": "Source nautical charts, technical manuals and digital publications. Specify the edition, coverage area and format.",
    "image": "/images/categories/cat-29-0.jpg",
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
    "name": "Maritime Training",
    "description": "Compare training centres, simulator courses and offshore programmes. Include the course, number of trainees and preferred dates.",
    "image": "/images/categories/cat-22-0.jpg",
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
    "name": "Maritime Research & Academia",
    "description": "Connect with research partners and vessel operators for fieldwork and marine data analysis. Share the research area and schedule.",
    "image": "/images/categories/cat-37-0.jpg",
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
    "name": "Hydrographic & Oceanographic Services",
    "description": "Arrange seabed surveys, bathymetric mapping and current studies. Describe the survey area and the data you need.",
    "image": "/images/categories/cat-35-0.jpg",
    "services": [
      "Hydrographic surveys",
      "Bathymetric mapping",
      "Current & tide studies",
      "Seabed sampling",
      "Nautical chart production",
      "Environmental baseline surveys"
    ]
  }
];
