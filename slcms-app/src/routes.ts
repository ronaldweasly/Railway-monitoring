// Real Indian Railway routes with approximate station coordinates.
// Enhanced with intermediate waypoints to visually follow actual rail alignments.

type Route = { lat: number; lng: number }[];

// --- Golden Quadrilateral ---

const DELHI_MUMBAI: Route = [
    { lat: 28.6139, lng: 77.2090 }, // New Delhi (NDLS)
    { lat: 28.50, lng: 77.24 },     // Okhla
    { lat: 27.1767, lng: 78.0081 }, // Agra Cantt (AGC)
    { lat: 26.2183, lng: 78.1828 }, // Gwalior (GWL)
    { lat: 25.4358, lng: 78.5685 }, // Jhansi (JHS)
    { lat: 24.25, lng: 78.43 },     // Bina (BINA)
    { lat: 23.2599, lng: 77.4126 }, // Bhopal (BPL)
    { lat: 22.7196, lng: 75.8577 }, // Indore (INDB)
    { lat: 22.30, lng: 75.30 },     // Khandwa (KNW)
    { lat: 21.1702, lng: 72.8311 }, // Surat (ST)
    { lat: 20.25, lng: 72.90 },     // Vapi (VAPI)
    { lat: 19.2183, lng: 72.8631 }, // Borivali (BVI)
    { lat: 19.0760, lng: 72.8777 }, // Mumbai Central (BCT)
];

const MUMBAI_CHENNAI: Route = [
  { lat: 19.0760, lng: 72.8777 }, // Mumbai (BCT)
  { lat: 18.5204, lng: 73.8567 }, // Pune (PUNE)
  { lat: 17.68, lng: 75.90 },     // Solapur (SUR)
  { lat: 17.30, lng: 76.83 },     // Kalaburagi (GR)
  { lat: 16.82, lng: 77.35 },     // Raichur (RC)
  { lat: 15.13, lng: 76.92 },     // Guntakal (GTL)
  { lat: 14.46, lng: 77.60 },     // Anantapur (ATP)
  { lat: 14.68, lng: 78.82 },     // Kadapa (HX)
  { lat: 13.62, lng: 79.41 },     // Renigunta (RU)
  { lat: 13.0827, lng: 80.2707 }, // Chennai Central (MAS)
];

const KOLKATA_DELHI: Route = [
  { lat: 22.5726, lng: 88.3639 }, // Howrah (HWH)
  { lat: 23.38, lng: 87.32 },     // Durgapur (DGR)
  { lat: 23.8041, lng: 86.4412 }, // Dhanbad (DHN)
  { lat: 24.80, lng: 85.00 },     // Gaya (GAYA)
  { lat: 25.3176, lng: 82.9739 }, // Varanasi (BSB)
  { lat: 25.43, lng: 81.84 },     // Prayagraj (PRYJ)
  { lat: 26.4499, lng: 80.3319 }, // Kanpur Central (CNB)
  { lat: 27.48, lng: 78.58 },     // Tundla (TDL)
  { lat: 28.6139, lng: 77.2090 }, // New Delhi (NDLS)
];

const CHENNAI_KOLKATA: Route = [
  { lat: 13.0827, lng: 80.2707 }, // Chennai Central (MAS)
  { lat: 14.44, lng: 79.98 },     // Nellore (NLR)
  { lat: 15.50, lng: 80.04 },     // Ongole (OGL)
  { lat: 16.5062, lng: 80.6480 }, // Vijayawada (BZA)
  { lat: 16.98, lng: 81.78 },     // Rajahmundry (RJY)
  { lat: 17.6868, lng: 83.2185 }, // Visakhapatnam (VSKP)
  { lat: 19.31, lng: 84.79 },     // Brahmapur (BAM)
  { lat: 20.2961, lng: 85.8245 }, // Bhubaneswar (BBS)
  { lat: 20.46, lng: 85.88 },     // Cuttack (CTC)
  { lat: 21.46, lng: 86.95 },     // Balasore (BLS)
  { lat: 22.33, lng: 87.33 },     // Kharagpur (KGP)
  { lat: 22.5726, lng: 88.3639 }, // Howrah (HWH)
];

// --- Golden Quadrilateral Diagonals ---

const CHENNAI_HYDERABAD: Route = [
  { lat: 13.0827, lng: 80.2707 }, // Chennai Central (MAS)
  { lat: 14.44, lng: 79.98 },     // Nellore (NLR)
  { lat: 15.50, lng: 80.04 },     // Ongole (OGL)
  { lat: 16.5062, lng: 80.6480 }, // Vijayawada (BZA)
  { lat: 17.00, lng: 79.58 },     // Khammam (KMT)
  { lat: 17.3850, lng: 78.4867 }, // Secunderabad (SC)
];

const DELHI_CHENNAI: Route = [
  { lat: 28.6139, lng: 77.2090 }, // New Delhi (NDLS)
  { lat: 27.1767, lng: 78.0081 }, // Agra Cantt (AGC)
  { lat: 25.4358, lng: 78.5685 }, // Jhansi (JHS)
  { lat: 23.2599, lng: 77.4126 }, // Bhopal (BPL)
  { lat: 22.77, lng: 77.73 },     // Itarsi (ET)
  { lat: 21.15, lng: 79.09 },     // Nagpur (NGP)
  { lat: 18.00, lng: 79.58 },     // Warangal (WL)
  { lat: 17.3850, lng: 78.4867 }, // Secunderabad (SC)
  { lat: 15.82, lng: 77.27 },     // Kurnool (KRNT)
  { lat: 14.68, lng: 78.82 },     // Kadapa (HX)
  { lat: 13.62, lng: 79.41 },     // Renigunta (RU)
  { lat: 13.0827, lng: 80.2707 }, // Chennai Central (MAS)
];

// --- Major Connecting Routes ---

const BANGALORE_MUMBAI: Route = [
  { lat: 12.9716, lng: 77.5946 }, // KSR Bangalore (SBC)
  { lat: 13.92, lng: 77.50 },     // Tumkur (TK)
  { lat: 14.82, lng: 76.92 },     // Davangere (DVG)
  { lat: 15.33, lng: 76.47 },     // Hubli (UBL)
  { lat: 15.8497, lng: 74.4977 }, // Belagavi (BGM)
  { lat: 16.85, lng: 74.58 },     // Miraj (MRJ)
  { lat: 17.65, lng: 74.01 },     // Satara
  { lat: 18.5204, lng: 73.8567 }, // Pune (PUNE)
  { lat: 19.0760, lng: 72.8777 }, // Mumbai (BCT)
];

const HYDERABAD_BANGALORE: Route = [
  { lat: 17.3850, lng: 78.4867 }, // Secunderabad (SC)
  { lat: 16.20, lng: 77.78 },     // Mahbubnagar (MBNR)
  { lat: 15.82, lng: 77.27 },     // Kurnool (KRNT)
  { lat: 14.4673, lng: 77.5942 }, // Anantapur (ATP)
  { lat: 13.63, lng: 77.49 },     // Hindupur (HUP)
  { lat: 12.9716, lng: 77.5946 }, // KSR Bangalore (SBC)
];

const PUNE_AHMEDABAD: Route = [
  { lat: 18.5204, lng: 73.8567 }, // Pune (PUNE)
  { lat: 19.08, lng: 73.26 },     // Kalyan (KYN)
  { lat: 19.29, lng: 73.08 },     // Bhiwandi Road
  { lat: 19.75, lng: 72.75 },     // Vasai Road (BSR)
  { lat: 21.1702, lng: 72.8311 }, // Surat (ST)
  { lat: 21.76, lng: 72.90 },     // Bharuch (BH)
  { lat: 22.30, lng: 73.18 },     // Vadodara (BRC)
  { lat: 22.69, lng: 72.86 },     // Anand (ANND)
  { lat: 23.0225, lng: 72.5714 }, // Ahmedabad (ADI)
];

const AHMEDABAD_DELHI: Route = [
  { lat: 23.0225, lng: 72.5714 }, // Ahmedabad (ADI)
  { lat: 23.58, lng: 72.93 },     // Mahesana (MSH)
  { lat: 24.28, lng: 72.85 },     // Palanpur (PNU)
  { lat: 24.89, lng: 74.62 },     // Abu Road (ABR)
  { lat: 26.29, lng: 74.63 },     // Ajmer (AII)
  { lat: 26.9124, lng: 75.7873 }, // Jaipur (JP)
  { lat: 27.50, lng: 76.62 },     // Alwar (AWR)
  { lat: 28.4595, lng: 77.0266 }, // Gurgaon (GGN)
  { lat: 28.6139, lng: 77.2090 }, // New Delhi (NDLS)
];

// --- Northeast & Cross-Country ---

const DELHI_GUWAHATI: Route = [
  { lat: 28.6139, lng: 77.2090 }, // New Delhi (NDLS)
  { lat: 26.8467, lng: 80.9462 }, // Lucknow (LKO)
  { lat: 26.4499, lng: 80.3319 }, // Kanpur (CNB)
  { lat: 25.60, lng: 85.10 },     // Patna (PNBE)
  { lat: 25.62, lng: 85.14 },     // Rajendra Nagar
  { lat: 25.38, lng: 86.98 },     // Katihar (KIR)
  { lat: 26.10, lng: 87.85 },     // Kishanganj
  { lat: 26.72, lng: 88.43 },     // New Jalpaiguri (NJP)
  { lat: 26.19, lng: 91.75 },     // Guwahati (GHY)
];

const MUMBAI_HOWRAH: Route = [
  { lat: 19.0760, lng: 72.8777 }, // Mumbai CST (CSMT)
  { lat: 19.99, lng: 73.78 },     // Nashik Road (NK)
  { lat: 21.00, lng: 75.56 },     // Bhusaval (BSL)
  { lat: 21.15, lng: 79.09 },     // Nagpur (NGP)
  { lat: 21.25, lng: 81.63 },     // Raipur (R)
  { lat: 22.09, lng: 82.14 },     // Bilaspur (BSP)
  { lat: 22.07, lng: 84.04 },     // Jharsuguda (JSG)
  { lat: 22.26, lng: 84.86 },     // Rourkela (ROU)
  { lat: 22.80, lng: 86.20 },     // Tatanagar (TATA)
  { lat: 22.33, lng: 87.33 },     // Kharagpur (KGP)
  { lat: 22.5726, lng: 88.3639 }, // Howrah (HWH)
];

// --- Southern Routes ---

const TRIVANDRUM_CHENNAI: Route = [
  { lat: 8.5241, lng: 76.9366 },  // Trivandrum Central (TVC)
  { lat: 8.89, lng: 76.61 },      // Kollam (QLN)
  { lat: 9.98, lng: 76.28 },      // Ernakulam (ERS)
  { lat: 10.52, lng: 76.21 },     // Thrissur (TCR)
  { lat: 10.79, lng: 76.65 },     // Palakkad (PGT)
  { lat: 11.0168, lng: 76.9558 }, // Coimbatore (CBE)
  { lat: 11.65, lng: 78.16 },     // Salem (SA)
  { lat: 10.79, lng: 78.68 },     // Trichy (TPJ)
  { lat: 11.94, lng: 79.49 },     // Villupuram (VM)
  { lat: 13.0827, lng: 80.2707 }, // Chennai Egmore (MS)
];

const BANGALORE_HOWRAH: Route = [
  { lat: 12.9716, lng: 77.5946 }, // KSR Bangalore (SBC)
  { lat: 14.4673, lng: 77.5942 }, // Dharmavaram (DMM)
  { lat: 15.13, lng: 76.92 },     // Guntakal (GTL)
  { lat: 16.5062, lng: 80.6480 }, // Vijayawada (BZA)
  { lat: 16.98, lng: 81.78 },     // Rajahmundry (RJY)
  { lat: 17.6868, lng: 83.2185 }, // Visakhapatnam (VSKP)
  { lat: 19.31, lng: 84.79 },     // Brahmapur (BAM)
  { lat: 20.2961, lng: 85.8245 }, // Bhubaneswar (BBS)
  { lat: 21.46, lng: 86.95 },     // Balasore (BLS)
  { lat: 22.33, lng: 87.33 },     // Kharagpur (KGP)
  { lat: 22.5726, lng: 88.3639 }, // Howrah (HWH)
];

// --- Western Routes ---

const JAIPUR_JAISALMER: Route = [
  { lat: 26.9124, lng: 75.7873 }, // Jaipur (JP)
  { lat: 26.45, lng: 74.64 },     // Ajmer (AII)
  { lat: 25.77, lng: 73.32 },     // Pali (PALI)
  { lat: 26.29, lng: 73.02 },     // Jodhpur (JU)
  { lat: 26.9157, lng: 70.9083 }, // Jaisalmer (JSM)
];

const LUCKNOW_MUMBAI: Route = [
  { lat: 26.8467, lng: 80.9462 }, // Lucknow (LKO)
  { lat: 26.4499, lng: 80.3319 }, // Kanpur (CNB)
  { lat: 25.4358, lng: 78.5685 }, // Jhansi (JHS)
  { lat: 23.2599, lng: 77.4126 }, // Bhopal (BPL)
  { lat: 22.77, lng: 77.73 },     // Itarsi (ET)
  { lat: 22.30, lng: 75.30 },     // Khandwa (KNW)
  { lat: 21.00, lng: 75.56 },     // Bhusaval (BSL)
  { lat: 19.99, lng: 73.78 },     // Nashik Road (NK)
  { lat: 19.0760, lng: 72.8777 }, // Mumbai CST (CSMT)
];


export const routes = {
    DELHI_MUMBAI,
    MUMBAI_CHENNAI,
    KOLKATA_DELHI,
    CHENNAI_KOLKATA,
    CHENNAI_HYDERABAD,
    DELHI_CHENNAI,
    BANGALORE_MUMBAI,
    HYDERABAD_BANGALORE,
    PUNE_AHMEDABAD,
    AHMEDABAD_DELHI,
    DELHI_GUWAHATI,
    MUMBAI_HOWRAH,
    TRIVANDRUM_CHENNAI,
    BANGALORE_HOWRAH,
    JAIPUR_JAISALMER,
    LUCKNOW_MUMBAI,
};

