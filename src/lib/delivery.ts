import type {
  CustomerOrder,
  DeliveryAddressLabel,
  FulfillmentMethod,
  SavedAddress,
  UserProfile,
} from '../types';

export const SERVICE_AREA_LABEL = 'Serving Philadelphia and South Jersey';
export const FULFILLMENT_DAY_LABEL = 'Mondays';
export const MIN_ORDER_CENTS = 5000; // $50.00 minimum food subtotal
export const FREE_DELIVERY_THRESHOLD_CENTS = 10000; // Free delivery over $100.00 within 15 miles
export const BASE_DELIVERY_FEE_CENTS = 1000; // $10.00 local delivery fee
export const EXTENDED_RADIUS_SURCHARGE_CENTS = 1000; // +$10.00 surcharge for all orders > 15 miles
export const DELIVERY_RADIUS_MILES = 15;

// Kitchen dispatch hub: Philadelphia / South Jersey Delaware River corridor
export const KITCHEN_ORIGIN = {
  lat: 39.9526,
  lng: -75.1652,
  label: 'Philadelphia / South Jersey Kitchen Hub',
} as const;

// Zero-cost local USPS ZCTA coordinate index covering Philadelphia, PA suburbs,
// South Jersey, and nearby Delaware for instant offline 15-mile radius verification.
const ZIP_COORDS: Record<string, readonly [number, number]> = {
  // Philadelphia PA (191xx)
  '19102': [39.9526, -75.1657],
  '19103': [39.9514, -75.1741],
  '19104': [39.9585, -75.1997],
  '19106': [39.9489, -75.1476],
  '19107': [39.9509, -75.1574],
  '19111': [40.0566, -75.0837],
  '19112': [39.8919, -75.1783],
  '19114': [40.0672, -75.0029],
  '19115': [40.0919, -75.0424],
  '19116': [40.1194, -75.0169],
  '19118': [40.0725, -75.2072],
  '19119': [40.0558, -75.1912],
  '19120': [40.0329, -75.1202],
  '19121': [39.9803, -75.1763],
  '19122': [39.9781, -75.1462],
  '19123': [39.9648, -75.1489],
  '19124': [40.0177, -75.0912],
  '19125': [39.9789, -75.1268],
  '19126': [40.0553, -75.1394],
  '19127': [40.0259, -75.2229],
  '19128': [40.0434, -75.2286],
  '19129': [40.0103, -75.1886],
  '19130': [39.9682, -75.1753],
  '19131': [39.9882, -75.2266],
  '19132': [39.9977, -75.1684],
  '19133': [39.9935, -75.1424],
  '19134': [39.9916, -75.1076],
  '19135': [40.0268, -75.0493],
  '19136': [40.0402, -75.0257],
  '19137': [39.9964, -75.0722],
  '19138': [40.0548, -75.1583],
  '19139': [39.9612, -75.2289],
  '19140': [40.0124, -75.1471],
  '19141': [40.0365, -75.1486],
  '19142': [39.9219, -75.2356],
  '19143': [39.9421, -75.2263],
  '19144': [40.0345, -75.1748],
  '19145': [39.9217, -75.1846],
  '19146': [39.9397, -75.1835],
  '19147': [39.9369, -75.1539],
  '19148': [39.9193, -75.1571],
  '19149': [40.0378, -75.0663],
  '19150': [40.0725, -75.1695],
  '19151': [39.9746, -75.2571],
  '19152': [40.0598, -75.0496],
  '19153': [39.8962, -75.2353],
  '19154': [40.0955, -74.9806],

  // PA Inner & Outer Suburbs (190xx, 193xx, 194xx, 189xx)
  '19001': [40.1235, -75.1181], // Abington (~12.1 mi)
  '19002': [40.1544, -75.2225], // Ambler (~14.3 mi)
  '19003': [40.0073, -75.2912], // Ardmore (~7.7 mi)
  '19004': [40.0087, -75.2335], // Bala Cynwyd (~5.3 mi)
  '19006': [40.1292, -75.0691], // Huntingdon Valley (~13.2 mi)
  '19007': [40.1008, -74.8518], // Bristol (~19.5 mi)
  '19008': [39.9762, -75.3574], // Broomall (~10.3 mi)
  '19010': [40.0241, -75.3179], // Bryn Mawr (~9.5 mi)
  '19012': [40.0609, -75.1079], // Cheltenham (~8.1 mi)
  '19013': [39.8496, -75.3557], // Chester (~12.4 mi)
  '19014': [39.8655, -75.4241], // Aston (~15.0 mi)
  '19015': [39.8749, -75.3887], // Brookhaven (~13.0 mi)
  '19018': [39.9301, -75.2951], // Clifton Heights (~7.1 mi)
  '19020': [40.1032, -74.9371], // Bensalem (~15.9 mi)
  '19022': [39.8624, -75.3352], // Crum Lynne (~10.9 mi)
  '19023': [39.9184, -75.2591], // Darby (~5.5 mi)
  '19025': [40.1419, -75.1667], // Dresher (~13.1 mi)
  '19026': [39.9469, -75.3029], // Drexel Hill (~7.3 mi)
  '19027': [40.0771, -75.1268], // Elkins Park (~8.8 mi)
  '19030': [40.1782, -74.8559], // Fairless Hills (~22.6 mi)
  '19031': [40.1045, -75.2063], // Flourtown (~10.7 mi)
  '19032': [39.8899, -75.2804], // Folcroft (~7.5 mi)
  '19033': [39.8842, -75.3176], // Folsom (~9.3 mi)
  '19034': [40.1401, -75.1972], // Fort Washington (~13.1 mi)
  '19035': [40.0365, -75.2768], // Gladwyne (~8.3 mi)
  '19036': [39.9001, -75.2932], // Glenolden (~7.7 mi)
  '19038': [40.1041, -75.1544], // Glenside (~10.5 mi)
  '19040': [40.1763, -75.1066], // Hatboro (~15.8 mi)
  '19041': [40.0119, -75.3046], // Haverford (~8.4 mi)
  '19044': [40.1788, -75.1476], // Horsham (~15.6 mi)
  '19046': [40.0959, -75.1257], // Jenkintown (~10.1 mi)
  '19047': [40.1744, -74.9225], // Langhorne (~20.0 mi)
  '19050': [39.9412, -75.2712], // Lansdowne (~5.7 mi)
  '19053': [40.1436, -74.9963], // Feasterville Trevose (~15.9 mi)
  '19054': [40.1542, -74.8286], // Levittown (~22.6 mi)
  '19055': [40.1422, -74.8559], // Levittown (~21.0 mi)
  '19056': [40.1612, -74.8726], // Levittown (~21.1 mi)
  '19057': [40.1731, -74.8705], // Levittown (~21.8 mi)
  '19060': [39.8871, -75.4792], // Garnet Valley (~17.2 mi)
  '19061': [39.8257, -75.4193], // Marcus Hook (~16.0 mi)
  '19063': [39.9168, -75.3877], // Media (~12.0 mi)
  '19064': [39.9277, -75.3347], // Springfield (~9.1 mi)
  '19066': [39.9977, -75.2528], // Merion Station (~5.6 mi)
  '19067': [40.2094, -74.7975], // Yardley / Morrisville (~26.3 mi)
  '19070': [39.9082, -75.3247], // Morton (~9.0 mi)
  '19072': [40.0087, -75.2607], // Narberth (~6.4 mi)
  '19073': [39.9862, -75.4008], // Newtown Square (~12.7 mi)
  '19074': [39.8891, -75.2974], // Norwood (~8.2 mi)
  '19076': [39.8856, -75.3081], // Prospect Park (~8.9 mi)
  '19078': [39.8806, -75.3241], // Ridley Park (~9.8 mi)
  '19079': [39.9041, -75.2683], // Sharon Hill (~6.4 mi)
  '19081': [39.9021, -75.3497], // Swarthmore (~10.4 mi)
  '19082': [39.9598, -75.2605], // Upper Darby (~5.1 mi)
  '19083': [39.9792, -75.3081], // Havertown (~7.8 mi)
  '19085': [40.0369, -75.3422], // Villanova (~11.0 mi)
  '19086': [39.8924, -75.3679], // Wallingford (~11.5 mi)
  '19087': [40.0445, -75.3877], // Wayne (~13.4 mi)
  '19090': [40.1436, -75.1157], // Willow Grove (~13.4 mi)
  '19094': [39.8693, -75.3358], // Woodlyn (~10.7 mi)
  '19095': [40.0882, -75.1497], // Wyncote (~9.4 mi)
  '19096': [39.9977, -75.2724], // Wynnewood (~6.5 mi)
  '19301': [40.0429, -75.4836], // Paoli (~18.0 mi)
  '19312': [40.0457, -75.4419], // Berwyn (~16.0 mi)
  '19333': [40.0459, -75.4241], // Devon (~15.1 mi)
  '19341': [40.0289, -75.6209], // Exton (~24.7 mi)
  '19355': [40.0362, -75.5138], // Malvern (~19.3 mi)
  '19380': [39.9746, -75.5989], // West Chester (~23.0 mi)
  '19382': [39.9369, -75.5959], // West Chester (~22.8 mi)
  '19401': [40.1215, -75.3399], // Norristown (~14.9 mi)
  '19403': [40.1322, -75.3891], // Trooper / Audubon (~17.1 mi)
  '19406': [40.0892, -75.3831], // King of Prussia (~14.9 mi)
  '19422': [40.1524, -75.2663], // Blue Bell (~14.8 mi)
  '19428': [40.0793, -75.3016], // Conshohocken (~11.3 mi)
  '19444': [40.0942, -75.2528], // Lafayette Hill (~10.8 mi)
  '19446': [40.2415, -75.2838], // Lansdale (~20.9 mi)
  '19460': [40.1304, -75.5149], // Phoenixville (~22.2 mi)
  '19462': [40.1023, -75.2747], // Plymouth Meeting (~11.8 mi)
  '19464': [40.2454, -75.6496], // Pottstown (~32.6 mi)
  '18901': [40.3101, -75.1299], // Doylestown (~24.8 mi)
  '18940': [40.2293, -74.9368], // Newtown (~22.6 mi)
  '18966': [40.1754, -75.0229], // Southampton (~17.1 mi)
  '18974': [40.2025, -75.0888], // Warminster (~17.7 mi)
  '18976': [40.2459, -75.1346], // Warrington (~20.3 mi)

  // South Jersey (080xx – 086xx)
  '08002': [39.9316, -75.0268], // Cherry Hill West (~7.5 mi)
  '08003': [39.8878, -74.9672], // Cherry Hill East (~11.4 mi)
  '08004': [39.7698, -74.8851], // Atco (~19.5 mi)
  '08005': [39.7523, -74.2226], // Barnegat (~51.9 mi)
  '08007': [39.8559, -75.0168], // Barrington (~10.3 mi)
  '08009': [39.7912, -74.9291], // Berlin (~16.8 mi)
  '08010': [40.0643, -74.9182], // Beverly (~15.2 mi)
  '08012': [39.8023, -75.0638], // Blackwood (~11.7 mi)
  '08015': [39.9737, -74.5789], // Browns Mills (~31.1 mi)
  '08016': [40.0712, -74.8649], // Burlington (~17.9 mi)
  '08020': [39.7973, -75.2371], // Clarksboro (~11.4 mi)
  '08021': [39.8112, -74.9838], // Clementon / Pine Hill (~13.7 mi)
  '08022': [40.0721, -74.7229], // Columbus (~24.9 mi)
  '08026': [39.8262, -74.9612], // Gibbsboro (~13.9 mi)
  '08027': [39.8287, -75.2918], // Gibbstown (~10.9 mi)
  '08028': [39.7029, -75.1118], // Glassboro (~17.5 mi)
  '08029': [39.8398, -75.0691], // Glendora (~9.3 mi)
  '08030': [39.8937, -75.1202], // Gloucester City (~4.7 mi)
  '08031': [39.8682, -75.0954], // Bellmawr (~6.9 mi)
  '08033': [39.8915, -75.0377], // Haddonfield (~8.0 mi)
  '08034': [39.9034, -75.0049], // Cherry Hill (~9.2 mi)
  '08035': [39.8798, -75.0643], // Haddon Heights (~7.3 mi)
  '08036': [39.9854, -74.8199], // Hainesport (~18.4 mi)
  '08037': [39.6365, -74.8024], // Hammonton (~29.2 mi)
  '08043': [39.8459, -74.9529], // Voorhees (~13.5 mi)
  '08045': [39.8654, -75.0252], // Lawnside (~9.5 mi)
  '08046': [40.0279, -74.8691], // Willingboro (~16.5 mi)
  '08048': [39.9612, -74.8088], // Lumberton (~18.9 mi)
  '08049': [39.8543, -75.0393], // Magnolia (~9.5 mi)
  '08051': [39.7946, -75.1716], // Mantua (~10.9 mi)
  '08052': [39.9529, -74.9968], // Maple Shade (~8.9 mi)
  '08053': [39.8912, -74.9218], // Marlton (~13.6 mi)
  '08054': [39.9341, -74.8909], // Mount Laurel (~14.6 mi)
  '08055': [39.8998, -74.8224], // Medford (~18.5 mi)
  '08056': [39.7568, -75.2252], // Mickleton (~13.9 mi)
  '08057': [39.9687, -74.9488], // Moorestown (~11.5 mi)
  '08059': [39.8748, -75.0912], // Mount Ephraim (~6.7 mi)
  '08060': [39.9929, -74.7879], // Mount Holly (~20.2 mi)
  '08061': [39.8112, -75.2074], // Mount Royal (~10.0 mi)
  '08062': [39.7393, -75.2241], // Mullica Hill (~15.1 mi)
  '08063': [39.8654, -75.1802], // National Park (~6.1 mi)
  '08065': [40.0087, -75.0285], // Palmyra (~8.2 mi)
  '08066': [39.8304, -75.2405], // Paulsboro (~9.3 mi)
  '08068': [39.9718, -74.6821], // Pemberton (~25.6 mi)
  '08069': [39.7248, -75.4671], // Penns Grove (~22.5 mi)
  '08070': [39.6562, -75.5138], // Pennsville (~27.6 mi)
  '08071': [39.7326, -75.1316], // Pitman (~15.3 mi)
  '08075': [40.0362, -74.9571], // Riverside / Delran (~12.4 mi)
  '08076': [40.0068, -75.0149], // Riverton (~8.8 mi)
  '08077': [40.0004, -74.9918], // Cinnaminson (~9.8 mi)
  '08078': [39.8512, -75.0702], // Runnemede (~8.6 mi)
  '08079': [39.5718, -75.4671], // Salem (~30.8 mi)
  '08080': [39.7662, -75.1449], // Sewell (~12.9 mi)
  '08081': [39.7176, -74.9693], // Sicklerville (~19.3 mi)
  '08083': [39.8498, -75.0268], // Somerdale (~10.2 mi)
  '08084': [39.8268, -75.0149], // Stratford (~11.8 mi)
  '08085': [39.7476, -75.3105], // Swedesboro (~16.1 mi)
  '08086': [39.8443, -75.1829], // Thorofare / West Deptford (~7.5 mi)
  '08088': [39.8693, -74.6968], // Vincentown / Tabernacle (~25.5 mi)
  '08089': [39.7235, -74.8552], // Waterford Works (~22.8 mi)
  '08090': [39.8054, -75.1463], // Wenonah (~10.2 mi)
  '08091': [39.8035, -74.9112], // West Berlin (~17.0 mi)
  '08093': [39.8693, -75.1257], // Westville (~6.1 mi)
  '08094': [39.6862, -74.9952], // Williamstown (~20.5 mi)
  '08096': [39.8382, -75.1527], // Woodbury / Deptford (~7.9 mi)
  '08097': [39.8182, -75.1482], // Woodbury Heights (~9.3 mi)
  '08098': [39.6512, -75.3282], // Woodstown (~22.5 mi)
  '08102': [39.9448, -75.1196], // Camden (~2.5 mi)
  '08103': [39.9368, -75.1157], // Camden (~2.8 mi)
  '08104': [39.9209, -75.1157], // Camden (~3.4 mi)
  '08105': [39.9448, -75.0879], // Camden (~4.1 mi)
  '08106': [39.8909, -75.0732], // Audubon (~6.5 mi)
  '08107': [39.9082, -75.0846], // Oaklyn / Westmont (~5.3 mi)
  '08108': [39.9182, -75.0716], // Collingswood (~5.5 mi)
  '08109': [39.9518, -75.0524], // Merchantville / Pennsauken (~6.0 mi)
  '08110': [39.9748, -75.0574], // Pennsauken (~5.9 mi)
  '08201': [39.4285, -74.4957], // Absecon (~50.9 mi)
  '08205': [39.4612, -74.4582], // Galloway (~50.7 mi)
  '08210': [39.0826, -74.8238], // Cape May Court House (~62.9 mi)
  '08225': [39.3698, -74.5518], // Northfield (~51.9 mi)
  '08226': [39.2776, -74.5746], // Ocean City (~56.4 mi)
  '08232': [39.3898, -74.5241], // Pleasantville (~52.0 mi)
  '08234': [39.3912, -74.6149], // Egg Harbor Twp (~48.7 mi)
  '08244': [39.3176, -74.5952], // Somers Point (~53.4 mi)
  '08302': [39.4273, -75.2341], // Bridgeton (~36.5 mi)
  '08330': [39.4523, -74.7277], // Mays Landing (~41.7 mi)
  '08332': [39.4021, -75.0393], // Millville (~38.6 mi)
  '08360': [39.4862, -75.0257], // Vineland (~33.1 mi)
  '08361': [39.4712, -74.9718], // Vineland (~34.8 mi)
  '08401': [39.3643, -74.4229], // Atlantic City (~56.7 mi)
  '08402': [39.3276, -74.5038], // Margate City (~55.7 mi)
  '08406': [39.3404, -74.4774], // Ventnor City (~56.0 mi)
  '08505': [40.1462, -74.7118], // Bordentown (~27.4 mi)
  '08520': [40.2696, -74.5232], // East Windsor (~40.5 mi)
  '08540': [40.3573, -74.6672], // Princeton (~38.5 mi)
  '08608': [40.2206, -74.7597], // Trenton (~28.3 mi)
  '08610': [40.1932, -74.7199], // Hamilton (~28.9 mi)
  '08618': [40.2421, -74.7971], // Trenton / Ewing (~27.9 mi)
  '08619': [40.2412, -74.6968], // Mercerville (~31.7 mi)
  '08648': [40.2973, -74.7293], // Lawrenceville (~33.2 mi)

  // Northern Delaware (197xx – 198xx)
  '19702': [39.6318, -75.7068], // Newark (~36.4 mi)
  '19711': [39.6837, -75.7497], // Newark (~36.2 mi)
  '19720': [39.6621, -75.5663], // New Castle (~29.3 mi)
  '19801': [39.7391, -75.5398], // Wilmington (~24.8 mi)
  '19803': [39.8054, -75.5398], // North Wilmington (~22.3 mi)
  '19808': [39.7296, -75.6602], // Wilmington (~30.5 mi)
  '19809': [39.7768, -75.4979], // Bellefonte (~21.4 mi)
  '19810': [39.8262, -75.5152], // Claymont (~20.5 mi)
};

// 3-digit prefix centroids for graceful fallback on uncommon ZIPs
const PREFIX3_COORDS: Record<string, readonly [number, number]> = {
  '191': [39.965, -75.165], // Philadelphia
  '190': [39.97, -75.29], // Inner PA suburbs
  '081': [39.93, -75.09], // Camden / Collingswood / Pennsauken
  '080': [39.88, -75.04], // Inner South Jersey
  '194': [40.13, -75.38], // Montgomery County PA
  '193': [39.99, -75.58], // Chester County PA
  '189': [40.24, -75.08], // Bucks County PA
  '085': [40.26, -74.66], // Mercer / Burlington outer NJ
  '086': [40.22, -74.74], // Trenton NJ
  '083': [39.46, -75.03], // Cumberland / Vineland NJ
  '082': [39.32, -74.61], // Shore / Cape May / Atlantic NJ
  '084': [39.36, -74.45], // Atlantic City NJ
  '198': [39.76, -75.55], // Wilmington DE
  '197': [39.66, -75.66], // New Castle County DE
};

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineMiles(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const earthRadiusMiles = 3958.7613;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadiusMiles * c * 10) / 10;
}

export function normalizeZip(zip: string | null | undefined): string {
  return (zip || '').replace(/\D/g, '').slice(0, 5);
}

export function isValidZip(zip: string | null | undefined): boolean {
  return /^\d{5}$/.test(normalizeZip(zip));
}

export interface RadiusCheckResult {
  zip: string;
  valid: boolean;
  knownZip: boolean;
  miles: number | null;
  withinRadius: boolean;
  outsideRadius: boolean;
  zoneLabel: string;
}

export function estimateDistanceFromKitchenMiles(
  rawZip: string | null | undefined
): RadiusCheckResult {
  const zip = normalizeZip(rawZip);
  if (!/^\d{5}$/.test(zip)) {
    return {
      zip,
      valid: false,
      knownZip: false,
      miles: null,
      withinRadius: false,
      outsideRadius: false,
      zoneLabel: 'Enter a valid 5-digit ZIP code to verify delivery distance.',
    };
  }

  const exact = ZIP_COORDS[zip];
  if (exact) {
    const miles = haversineMiles(
      KITCHEN_ORIGIN.lat,
      KITCHEN_ORIGIN.lng,
      exact[0],
      exact[1]
    );
    const withinRadius = miles <= DELIVERY_RADIUS_MILES;
    return {
      zip,
      valid: true,
      knownZip: true,
      miles,
      withinRadius,
      outsideRadius: !withinRadius,
      zoneLabel: withinRadius
        ? `~${miles.toFixed(1)} mi · Within 15-mile local delivery radius`
        : `~${miles.toFixed(1)} mi · Over 15 miles (+$10 extended delivery fee)`,
    };
  }

  const prefix3 = zip.slice(0, 3);
  const fallback = PREFIX3_COORDS[prefix3];
  if (fallback) {
    const miles = haversineMiles(
      KITCHEN_ORIGIN.lat,
      KITCHEN_ORIGIN.lng,
      fallback[0],
      fallback[1]
    );
    const withinRadius = miles <= DELIVERY_RADIUS_MILES;
    return {
      zip,
      valid: true,
      knownZip: false,
      miles,
      withinRadius,
      outsideRadius: !withinRadius,
      zoneLabel: withinRadius
        ? `~${miles.toFixed(1)} mi (area est.) · Within 15-mile local delivery radius`
        : `~${miles.toFixed(1)} mi (area est.) · Over 15 miles (+$10 extended delivery fee)`,
    };
  }

  // Outside Philadelphia / South Jersey metro prefixes -> treated as extended (> 15 mi)
  return {
    zip,
    valid: true,
    knownZip: false,
    miles: 30,
    withinRadius: false,
    outsideRadius: true,
    zoneLabel:
      'Outside core Philadelphia & South Jersey 15-mile radius (+$10 extended delivery fee)',
  };
}

export function normalizeSavedAddress(
  raw: Partial<SavedAddress> | null | undefined
): SavedAddress | null {
  if (!raw) return null;
  const street = (raw.street || '').trim().slice(0, 140);
  const unit = (raw.unit || '').trim().slice(0, 40);
  const city = (raw.city || '').trim().slice(0, 80);
  const state = (raw.state || '').trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
  const zip = normalizeZip(raw.zip);
  const instructions = (raw.instructions || '').trim().slice(0, 240);

  if (!street && !city && !state && !zip && !unit && !instructions) {
    return null;
  }

  return {
    street,
    unit: unit || null,
    city,
    state,
    zip,
    instructions: instructions || null,
  };
}

export function isCompleteSavedAddress(
  addr: SavedAddress | null | undefined
): addr is SavedAddress {
  if (!addr) return false;
  return (
    addr.street.trim().length >= 3 &&
    addr.city.trim().length >= 2 &&
    /^[A-Z]{2}$/.test(addr.state.trim().toUpperCase()) &&
    /^\d{5}$/.test(normalizeZip(addr.zip))
  );
}

export function validateSavedAddress(
  addr: Partial<SavedAddress> | null | undefined,
  label = 'Address'
): string | null {
  const normalized = normalizeSavedAddress(addr);
  if (!normalized) return null; // Blank optional address is allowed
  if (normalized.street.length < 3) {
    return `${label}: Please enter a street address.`;
  }
  if (normalized.city.length < 2) {
    return `${label}: Please enter a city.`;
  }
  if (!/^[A-Z]{2}$/.test(normalized.state)) {
    return `${label}: Please enter a 2-letter state (e.g., PA or NJ).`;
  }
  if (!/^\d{5}$/.test(normalized.zip)) {
    return `${label}: Please enter a valid 5-digit ZIP code.`;
  }
  return null;
}

export function formatAddressSingleLine(
  addr: SavedAddress | null | undefined
): string {
  if (!addr || !addr.street) return '';
  const line1 = addr.unit ? `${addr.street}, ${addr.unit}` : addr.street;
  const line2 = [addr.city, [addr.state, addr.zip].filter(Boolean).join(' ')]
    .filter(Boolean)
    .join(', ');
  return [line1, line2].filter(Boolean).join(', ');
}

export function addressesMatch(
  a: SavedAddress | null | undefined,
  b: SavedAddress | null | undefined
): boolean {
  if (!isCompleteSavedAddress(a) || !isCompleteSavedAddress(b)) return false;
  const clean = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  return (
    clean(a.street) === clean(b.street) &&
    clean(a.city) === clean(b.city) &&
    clean(a.state) === clean(b.state) &&
    normalizeZip(a.zip) === normalizeZip(b.zip)
  );
}

export interface ProfileCrossCheckResult {
  matchedLabel: 'home' | 'work' | null;
  verifiedFromProfile: boolean;
  hasAnyProfileAddress: boolean;
  summary: string;
}

export function crossCheckProfileDeliveryAddress(
  profile: UserProfile | null | undefined,
  enteredAddress: SavedAddress | null | undefined
): ProfileCrossCheckResult {
  const home = normalizeSavedAddress(profile?.homeAddress);
  const work = normalizeSavedAddress(profile?.workAddress);
  const hasHome = isCompleteSavedAddress(home);
  const hasWork = isCompleteSavedAddress(work);
  const hasAnyProfileAddress = hasHome || hasWork;

  if (!isCompleteSavedAddress(enteredAddress)) {
    return {
      matchedLabel: null,
      verifiedFromProfile: false,
      hasAnyProfileAddress,
      summary: hasAnyProfileAddress
        ? 'Select your saved Home or Work address below to verify your delivery radius.'
        : 'Add your delivery address below (you can save it to your profile for faster Monday deliveries).',
    };
  }

  if (hasHome && addressesMatch(enteredAddress, home)) {
    return {
      matchedLabel: 'home',
      verifiedFromProfile: true,
      hasAnyProfileAddress,
      summary: 'Verified against your saved Home profile address.',
    };
  }

  if (hasWork && addressesMatch(enteredAddress, work)) {
    return {
      matchedLabel: 'work',
      verifiedFromProfile: true,
      hasAnyProfileAddress,
      summary: 'Verified against your saved Work profile address.',
    };
  }

  if (hasAnyProfileAddress) {
    return {
      matchedLabel: null,
      verifiedFromProfile: false,
      hasAnyProfileAddress,
      summary:
        'Using a different address than your saved profile. Radius verified using the ZIP entered above.',
    };
  }

  return {
    matchedLabel: null,
    verifiedFromProfile: false,
    hasAnyProfileAddress: false,
    summary:
      'No Home or Work address saved on your profile yet — check the box below to save this address for Kate & faster reorders.',
  };
}

export interface OrderPricingBreakdown {
  foodSubtotalCents: number;
  discountCents: number;
  discountedFoodCents: number;
  meetsMinimum: boolean;
  minimumShortfallCents: number;
  fulfillmentMethod: FulfillmentMethod;
  baseDeliveryCents: number;
  extendedRadiusSurchargeCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  freeDeliveryShortfallCents: number;
  qualifiesForFreeLocalDelivery: boolean;
  radius: RadiusCheckResult | null;
}

export function calculateOrderPricing(params: {
  foodSubtotalCents: number;
  discountCents?: number;
  fulfillmentMethod: FulfillmentMethod;
  deliveryZip?: string | null;
}): OrderPricingBreakdown {
  const foodSubtotalCents = Math.max(0, Math.round(params.foodSubtotalCents));
  const discountCents = Math.min(
    foodSubtotalCents,
    Math.max(0, Math.round(params.discountCents ?? 0))
  );
  const discountedFoodCents = Math.max(0, foodSubtotalCents - discountCents);
  const meetsMinimum = foodSubtotalCents >= MIN_ORDER_CENTS;
  const minimumShortfallCents = Math.max(0, MIN_ORDER_CENTS - foodSubtotalCents);

  if (params.fulfillmentMethod !== 'delivery') {
    return {
      foodSubtotalCents,
      discountCents,
      discountedFoodCents,
      meetsMinimum,
      minimumShortfallCents,
      fulfillmentMethod: 'pickup',
      baseDeliveryCents: 0,
      extendedRadiusSurchargeCents: 0,
      deliveryFeeCents: 0,
      totalCents: discountedFoodCents,
      freeDeliveryShortfallCents: 0,
      qualifiesForFreeLocalDelivery: false,
      radius: null,
    };
  }

  const radius = estimateDistanceFromKitchenMiles(params.deliveryZip);
  const qualifiesForFreeLocalDelivery =
    foodSubtotalCents > FREE_DELIVERY_THRESHOLD_CENTS;
  const baseDeliveryCents = qualifiesForFreeLocalDelivery
    ? 0
    : BASE_DELIVERY_FEE_CENTS;
  const extendedRadiusSurchargeCents =
    radius.valid && radius.outsideRadius ? EXTENDED_RADIUS_SURCHARGE_CENTS : 0;
  const deliveryFeeCents = baseDeliveryCents + extendedRadiusSurchargeCents;
  const freeDeliveryShortfallCents = qualifiesForFreeLocalDelivery
    ? 0
    : FREE_DELIVERY_THRESHOLD_CENTS - foodSubtotalCents + 1;

  return {
    foodSubtotalCents,
    discountCents,
    discountedFoodCents,
    meetsMinimum,
    minimumShortfallCents,
    fulfillmentMethod: 'delivery',
    baseDeliveryCents,
    extendedRadiusSurchargeCents,
    deliveryFeeCents,
    totalCents: discountedFoodCents + deliveryFeeCents,
    freeDeliveryShortfallCents,
    qualifiesForFreeLocalDelivery,
    radius,
  };
}

function toIsoDateLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface MondayOption {
  iso: string;
  label: string;
  isNextUpcoming: boolean;
}

export function getUpcomingMondays(
  count = 6,
  fromDate: Date = new Date()
): MondayOption[] {
  const start = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate()
  );
  const dow = start.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  // Always target the upcoming Monday (if today is Monday, advance 7 days so prep cutoff isn't missed;
  // callers checking the current week's Monday can use getCurrentMondayIso).
  const daysUntilMonday = dow === 1 ? 7 : (8 - dow) % 7;
  const firstMonday = new Date(start);
  firstMonday.setDate(start.getDate() + daysUntilMonday);

  const options: MondayOption[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(firstMonday);
    d.setDate(firstMonday.getDate() + i * 7);
    const iso = toIsoDateLocal(d);
    const label = d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    options.push({
      iso,
      label: i === 0 ? `${label} (Next Monday)` : label,
      isNextUpcoming: i === 0,
    });
  }
  return options;
}

export function isMondayDate(isoDate: string | null | undefined): boolean {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getDay() === 1;
}

export function getActiveDeliveryMondayIso(fromDate: Date = new Date()): string {
  const start = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate()
  );
  const dow = start.getDay();
  // On Monday itself, today is the active Monday delivery day! Tue–Sun -> upcoming Monday.
  const daysAhead = dow === 1 ? 0 : (8 - dow) % 7;
  const target = new Date(start);
  target.setDate(start.getDate() + daysAhead);
  return toIsoDateLocal(target);
}

export interface WeeklyDeliveryStats {
  targetMondayIso: string;
  targetMondayLabel: string;
  thisWeekDeliveries: number;
  thisWeekWithinRadius: number;
  thisWeekExtendedRadius: number;
  totalActiveDeliveries: number;
  thisWeekPickupCount: number;
}

export function countWeeklyDeliveries(
  orders: CustomerOrder[],
  referenceDate: Date = new Date()
): WeeklyDeliveryStats {
  const targetMondayIso = getActiveDeliveryMondayIso(referenceDate);
  const [y, m, d] = targetMondayIso.split('-').map(Number);
  const mondayDate = new Date(y, m - 1, d);
  const targetMondayLabel = mondayDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  // Week window: 2 days before target Monday through 4 days after target Monday
  // (captures orders targeting this week's Monday plus any same-week rescheduled drop-offs)
  const windowStart = new Date(mondayDate);
  windowStart.setDate(mondayDate.getDate() - 2);
  const windowEnd = new Date(mondayDate);
  windowEnd.setDate(mondayDate.getDate() + 4);
  const startIso = toIsoDateLocal(windowStart);
  const endIso = toIsoDateLocal(windowEnd);

  let thisWeekDeliveries = 0;
  let thisWeekWithinRadius = 0;
  let thisWeekExtendedRadius = 0;
  let totalActiveDeliveries = 0;
  let thisWeekPickupCount = 0;

  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    const isDelivery = order.fulfillmentMethod === 'delivery';
    const isOpen = order.status !== 'completed';
    const pref = (order.preferredDate || '').trim();
    const inTargetWeek = pref
      ? pref >= startIso && pref <= endIso
      : isOpen;

    if (isDelivery) {
      if (isOpen) totalActiveDeliveries += 1;
      if (inTargetWeek) {
        thisWeekDeliveries += 1;
        if (order.deliveryOutsideRadius) {
          thisWeekExtendedRadius += 1;
        } else {
          thisWeekWithinRadius += 1;
        }
      }
    } else if (inTargetWeek) {
      thisWeekPickupCount += 1;
    }
  }

  return {
    targetMondayIso,
    targetMondayLabel,
    thisWeekDeliveries,
    thisWeekWithinRadius,
    thisWeekExtendedRadius,
    totalActiveDeliveries,
    thisWeekPickupCount,
  };
}

export function getDeliveryLabelText(
  label: DeliveryAddressLabel | null | undefined
): string {
  if (label === 'home') return 'Home';
  if (label === 'work') return 'Work';
  return 'Delivery Address';
}

export function resolveServiceArea(configured?: string | null): string {
  const trimmed = (configured || '').trim();
  return trimmed || SERVICE_AREA_LABEL;
}
