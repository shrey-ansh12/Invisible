import { buildEuLocaleDictionaries } from "./eu-locales";
import { AppLocale } from "./types";

export interface MapLocaleStrings {
  bannerTitle: string;
  suppressedLabel: string;
  hideSidebar: string;
  showSidebar: string;
  filtersHeading: string;
  searchPlaceholder: string;
  resetBtn: string;
  supportNeed: string;
  allNeeds: string;
  language: string;
  anyLanguage: string;
  format: string;
  fmtAll: string;
  fmtInPerson: string;
  fmtOnline: string;
  sortBy: string;
  sortRelevance: string;
  sortGap: string;
  sortActive: string;
  accessibility: string;
  accAnonymous: string;
  accWheelchair: string;
  accSenior: string;
  accQuiet: string;
  accScreenReader: string;
  highGapOnly: string;
  layerAll: string;
  layerGaps: string;
  layerJoined: string;
  mapStyle: string;
  styleEsri: string;
  styleLight: string;
  styleDark: string;
  styleSatellite: string;
  styleOsm: string;
  dropPin: string;
  dropPinActive: string;
  recenter: string;
  mapView: string;
  tableView: string;
  citySearchPlaceholder: string;
  locateBtn: string;
  allCities: string;
  returnAllCities: string;
  legendJoined: string;
  legendOpen: string;
  legendHighGap: string;
  legendVeryHighGap: string;
  gapsHeading: string;
  radarHeading: string;
  launchBtn: string;
  joinBtn: string;
  leaveBtn: string;
  thCity: string;
  thCategory: string;
  thDemand: string;
  thActive: string;
  thStatus: string;
  statusUnmet: string;
  statusCovered: string;
  noMatches: string;
  categories: {
    international_students: string;
    senior_digital: string;
    study_buddies: string;
    remote_workers: string;
    peer_support: string;
    language_exchange: string;
    accessible_online: string;
  };
}

export interface LocaleDictionary {
  code: AppLocale;
  label: string;
  flag: string;
  tagline: string;
  heroLineOne: string;
  heroLineTwo: string;
  heroSubtitle: string;
  primaryCta: string;
  modeIndividual: string;
  modeOrganizer: string;
  nav: {
    overview: string;
    matching: string;
    checkin: string;
    radar: string;
    hub: string;
    charity: string;
    impact: string;
    privacy: string;
  };
  map: MapLocaleStrings;
}

export const LANGUAGE_LIST: Array<{
  code: AppLocale;
  label: string;
  englishName: string;
}> = [
  { code: "en", label: "English", englishName: "English" },
  { code: "de", label: "Deutsch", englishName: "German" },
  { code: "fr", label: "Français (French)", englishName: "French" },
  { code: "es", label: "Español (Spanish)", englishName: "Spanish" },
  { code: "it", label: "Italiano (Italian)", englishName: "Italian" },
  { code: "pt", label: "Português (Portuguese)", englishName: "Portuguese" },
  { code: "nl", label: "Nederlands (Dutch)", englishName: "Dutch" },
  { code: "pl", label: "Polski (Polish)", englishName: "Polish" },
  { code: "uk", label: "Українська (Ukrainian)", englishName: "Ukrainian" },
  { code: "ro", label: "Română (Romanian)", englishName: "Romanian" },
  { code: "el", label: "Ελληνικά (Greek)", englishName: "Greek" },
  { code: "cs", label: "Čeština (Czech)", englishName: "Czech" },
  { code: "sv", label: "Svenska (Swedish)", englishName: "Swedish" },
  { code: "hu", label: "Magyar (Hungarian)", englishName: "Hungarian" },
  { code: "bg", label: "Български (Bulgarian)", englishName: "Bulgarian" },
  { code: "da", label: "Dansk (Danish)", englishName: "Danish" },
  { code: "fi", label: "Suomi (Finnish)", englishName: "Finnish" },
  { code: "sk", label: "Slovenčina (Slovak)", englishName: "Slovak" },
  { code: "hr", label: "Hrvatski (Croatian)", englishName: "Croatian" },
  { code: "sl", label: "Slovenščina (Slovenian)", englishName: "Slovenian" },
  { code: "lt", label: "Lietuvių (Lithuanian)", englishName: "Lithuanian" },
  { code: "lv", label: "Latviešu (Latvian)", englishName: "Latvian" },
  { code: "et", label: "Eesti (Estonian)", englishName: "Estonian" },
  { code: "mt", label: "Malti (Maltese)", englishName: "Maltese" },
  { code: "ga", label: "Gaeilge (Irish)", englishName: "Irish" },
  { code: "no", label: "Norsk (Norwegian)", englishName: "Norwegian" },
  { code: "is", label: "Íslenska (Icelandic)", englishName: "Icelandic" },
  { code: "sr", label: "Српски (Serbian)", englishName: "Serbian" },
  { code: "bs", label: "Bosanski (Bosnian)", englishName: "Bosnian" },
  { code: "sq", label: "Shqip (Albanian)", englishName: "Albanian" },
  { code: "mk", label: "Македонски (Macedonian)", englishName: "Macedonian" },
  { code: "be", label: "Беларуская (Belarusian)", englishName: "Belarusian" },
  { code: "ru", label: "Русский (Russian)", englishName: "Russian" },
  { code: "tr", label: "Türkçe (Turkish)", englishName: "Turkish" },
  { code: "ca", label: "Català (Catalan)", englishName: "Catalan" },
  { code: "eu", label: "Euskara (Basque)", englishName: "Basque" },
  { code: "gl", label: "Galego (Galician)", englishName: "Galician" },
  { code: "cy", label: "Cymraeg (Welsh)", englishName: "Welsh" },
  { code: "lb", label: "Lëtzebuergesch (Luxembourgish)", englishName: "Luxembourgish" },
  { code: "hi", label: "हिन्दी (Hindi)", englishName: "Hindi" },
];

const en: LocaleDictionary = {
  code: "en",
  label: "English",
  flag: "EN",
  tagline: "Privacy first community inclusion",
  heroLineOne: "Belong in a new city",
  heroLineTwo: "without exposing yourself",
  heroSubtitle:
    "INVISIBLE helps international students, seniors, and remote workers find trusted local circles through private check ins and anonymous community maps.",
  primaryCta: "Open interactive workspace",
  modeIndividual: "Individual",
  modeOrganizer: "Organizer",
  nav: {
    overview: "Overview",
    matching: "Matching",
    checkin: "Check in",
    radar: "Inclusion map",
    hub: "Communities",
    charity: "Charity events",
    impact: "Impact",
    privacy: "Privacy",
  },
  map: {
    bannerTitle: "Community Inclusion Map (K anonymous intelligence)",
    suppressedLabel: "Small cohorts suppressed",
    hideSidebar: "Hide Sidebar",
    showSidebar: "Filters & Options",
    filtersHeading: "Search & Filters",
    searchPlaceholder: "Search study buddy, senior, Hindi, quiet...",
    resetBtn: "Reset",
    supportNeed: "Support Need",
    allNeeds: "All Needs",
    language: "Language",
    anyLanguage: "Any Language",
    format: "Format",
    fmtAll: "In-person & Online",
    fmtInPerson: "In-person Only",
    fmtOnline: "Online / Hybrid",
    sortBy: "Sort By",
    sortRelevance: "AI Match & Welcoming",
    sortGap: "Highest Gap Priority",
    sortActive: "Most Active Groups",
    accessibility: "Accessibility",
    accAnonymous: "Anonymous-Friendly",
    accWheelchair: "Wheelchair Accessible",
    accSenior: "Senior-Friendly",
    accQuiet: "Quiet / Sensory-Friendly",
    accScreenReader: "Screen-Reader Friendly",
    highGapOnly: "High-Gap Zones Only",
    layerAll: "All layers",
    layerGaps: "Unmet gaps",
    layerJoined: "Joined",
    mapStyle: "Map Style",
    styleEsri: "Streets (Esri World Street Map)",
    styleLight: "Light (Esri Light Gray + Labels)",
    styleDark: "Dark (Esri Dark Gray + Labels)",
    styleSatellite: "Satellite (Esri World Imagery)",
    styleOsm: "OpenStreetMap (Free)",
    dropPin: "Drop Pin",
    dropPinActive: "Click Map...",
    recenter: "Recenter",
    mapView: "Map View",
    tableView: "Accessible List",
    citySearchPlaceholder: "Search any city in the world for social help...",
    locateBtn: "Locate on Map",
    allCities: "All cities",
    returnAllCities: "All cities",
    legendJoined: "Joined community",
    legendOpen: "Open community",
    legendHighGap: "High unmet gap",
    legendVeryHighGap: "Very high unmet gap",
    gapsHeading: "Aggregated connection gaps by city and category",
    radarHeading: "Community opportunity radar",
    launchBtn: "Launch suggested community",
    joinBtn: "Join community",
    leaveBtn: "Leave community",
    thCity: "City",
    thCategory: "Category",
    thDemand: "Demand Band",
    thActive: "Active Groups",
    thStatus: "Status",
    statusUnmet: "Unmet gap",
    statusCovered: "Covered",
    noMatches: "No communities match your current filters.",
    categories: {
      international_students: "International Students",
      senior_digital: "Senior Digital Help",
      study_buddies: "Study Buddies",
      remote_workers: "Remote Workers",
      peer_support: "Peer Support",
      language_exchange: "Language Exchange",
      accessible_online: "Accessible Online Spaces",
    },
  },
};

const de: LocaleDictionary = {
  code: "de",
  label: "Deutsch",
  flag: "DE",
  tagline: "Datenschutzfreundliche Gemeinschaft",
  heroLineOne: "Ankommen in der Stadt",
  heroLineTwo: "ohne Sichtbarkeitsdruck",
  heroSubtitle:
    "INVISIBLE verbindet internationale Studierende, Seniorinnen und Remote Arbeitende durch private Check ins und anonyme Karten für lokale Gruppen.",
  primaryCta: "Interaktiven Bereich öffnen",
  modeIndividual: "Einzelperson",
  modeOrganizer: "Organisation",
  nav: {
    overview: "Übersicht",
    matching: "Matching",
    checkin: "Check in",
    radar: "Inklusionskarte",
    hub: "Gruppen",
    charity: "Wohltätigkeit",
    impact: "Wirkung",
    privacy: "Datenschutz",
  },
  map: {
    bannerTitle: "Community-Inklusionskarte (k-Anonyme Intelligenz)",
    suppressedLabel: "Kleine Gruppen verborgen",
    hideSidebar: "Seitenleiste ausblenden",
    showSidebar: "Filter & Optionen",
    filtersHeading: "Suche & Filter",
    searchPlaceholder: "Suche Lerngruppe, Senioren, Hindi, ruhig...",
    resetBtn: "Zurücksetzen",
    supportNeed: "Unterstützungsbedarf",
    allNeeds: "Alle Bedarfe",
    language: "Sprache",
    anyLanguage: "Alle Sprachen",
    format: "Format",
    fmtAll: "Vor Ort & Online",
    fmtInPerson: "Nur Vor Ort",
    fmtOnline: "Online / Hybrid",
    sortBy: "Sortieren nach",
    sortRelevance: "KI-Match & Willkommen",
    sortGap: "Höchste Versorgungslücke",
    sortActive: "Meiste aktive Gruppen",
    accessibility: "Barrierefreiheit",
    accAnonymous: "Anonym-freundlich",
    accWheelchair: "Rollstuhlgerecht",
    accSenior: "Seniorenfreundlich",
    accQuiet: "Ruhig / Reizarm",
    accScreenReader: "Screenreader-freundlich",
    highGapOnly: "Nur hohe Lücken",
    layerAll: "Alle Ebenen",
    layerGaps: "Versorgungslücken",
    layerJoined: "Beigetreten",
    mapStyle: "Kartenstil",
    styleEsri: "Straßen (Esri World Street)",
    styleLight: "Hell (Esri Light Gray + Beschriftung)",
    styleDark: "Dunkel (Esri Dark Gray + Beschriftung)",
    styleSatellite: "Satellit (Esri World Imagery)",
    styleOsm: "OpenStreetMap (Kostenlos)",
    dropPin: "Pin setzen",
    dropPinActive: "Karte klicken...",
    recenter: "Zentrieren",
    mapView: "Kartenansicht",
    tableView: "Barrierefreie Liste",
    citySearchPlaceholder: "Beliebige Stadt weltweit für soziale Hilfe suchen...",
    locateBtn: "Auf Karte zeigen",
    allCities: "Alle Städte",
    returnAllCities: "Alle Städte",
    legendJoined: "Beigetretene Gruppe",
    legendOpen: "Offene Gruppe",
    legendHighGap: "Hohe Lücke",
    legendVeryHighGap: "Sehr hohe Lücke",
    gapsHeading: "Aggregierte Verbindungslücken nach Stadt und Kategorie",
    radarHeading: "Community-Chancen-Radar",
    launchBtn: "Vorgeschlagene Gruppe starten",
    joinBtn: "Gruppe beitreten",
    leaveBtn: "Gruppe verlassen",
    thCity: "Stadt",
    thCategory: "Kategorie",
    thDemand: "Bedarfsband",
    thActive: "Aktive Gruppen",
    thStatus: "Status",
    statusUnmet: "Offene Lücke",
    statusCovered: "Abgedeckt",
    noMatches: "Keine Gruppen passen zu den aktuellen Filtern.",
    categories: {
      international_students: "Internationale Studierende",
      senior_digital: "Digitale Seniorenhilfe",
      study_buddies: "Lernpartner",
      remote_workers: "Remote-Arbeitende",
      peer_support: "Peer-Unterstützung",
      language_exchange: "Sprachaustausch",
      accessible_online: "Barrierefreie Online-Räume",
    },
  },
};

const hi: LocaleDictionary = {
  code: "hi",
  label: "हिन्दी",
  flag: "HI",
  tagline: "गोपनीयता प्रथम समुदाय जुड़ाव",
  heroLineOne: "नए शहर में जुड़ें",
  heroLineTwo: "बिना पहचान उजागर किए",
  heroSubtitle:
    "INVISIBLE निजी चेक इन और गुमनाम सामुदायिक मानचित्रों के माध्यम से अंतरराष्ट्रीय छात्रों, वरिष्ठ नागरिकों और दूरस्थ कर्मचारियों को स्थानीय समूहों से जोड़ता है।",
  primaryCta: "इंटरैक्टिव डेमो खोलें",
  modeIndividual: "व्यक्तिगत",
  modeOrganizer: "आयोजक",
  nav: {
    overview: "अवलोकन",
    matching: "मिलान",
    checkin: "चेक इन",
    radar: "समावेशन मानचित्र",
    hub: "समुदाय",
    charity: "चैरिटी कार्यक्रम",
    impact: "प्रभाव",
    privacy: "गोपनीयता",
  },
  map: {
    bannerTitle: "सामुदायिक समावेशन मानचित्र (k-गुमनाम बुद्धिमत्ता)",
    suppressedLabel: "छोटे समूह छिपाए गए",
    hideSidebar: "साइडबार छिपाएँ",
    showSidebar: "फ़िल्टर और विकल्प",
    filtersHeading: "खोज और फ़िल्टर",
    searchPlaceholder: "अध्ययन साथी, वरिष्ठ, हिन्दी, शांत खोजें...",
    resetBtn: "रीसेट करें",
    supportNeed: "सहायता आवश्यकता",
    allNeeds: "सभी आवश्यकताएँ",
    language: "भाषा",
    anyLanguage: "कोई भी भाषा",
    format: "प्रारूप",
    fmtAll: "ऑफ़लाइन और ऑनलाइन",
    fmtInPerson: "केवल ऑफ़लाइन",
    fmtOnline: "ऑनलाइन / हाइब्रिड",
    sortBy: "क्रमबद्ध करें",
    sortRelevance: "AI मिलान और स्वागत",
    sortGap: "उच्चतम अंतर प्राथमिकता",
    sortActive: "अधिकतम सक्रिय समूह",
    accessibility: "सुगम्यता",
    accAnonymous: "गुमनाम-अनुकूल",
    accWheelchair: "व्हीलचेयर सुलभ",
    accSenior: "वरिष्ठ-अनुकूल",
    accQuiet: "शांत / संवेदी-अनुकूल",
    accScreenReader: "स्क्रीन-रीडर अनुकूल",
    highGapOnly: "केवल उच्च-अंतर क्षेत्र",
    layerAll: "सभी परतें",
    layerGaps: "अपूर्ण अंतर",
    layerJoined: "शामिल",
    mapStyle: "मानचित्र शैली",
    styleEsri: "सड़कें (Esri World Street)",
    styleLight: "हल्का (Esri Light Gray + लेबल)",
    styleDark: "गहरा (Esri Dark Gray + लेबल)",
    styleSatellite: "सैटेलाइट (Esri World Imagery)",
    styleOsm: "OpenStreetMap (निःशुल्क)",
    dropPin: "पिन लगाएँ",
    dropPinActive: "मानचित्र पर क्लिक करें...",
    recenter: "केंद्रित करें",
    mapView: "मानचित्र दृश्य",
    tableView: "सुलभ सूची",
    citySearchPlaceholder: "सामाजिक सहायता के लिए दुनिया का कोई भी शहर खोजें...",
    locateBtn: "मानचित्र पर दिखाएँ",
    allCities: "सभी शहर",
    returnAllCities: "सभी शहर",
    legendJoined: "जुड़ा समुदाय",
    legendOpen: "खुला समुदाय",
    legendHighGap: "उच्च अपूर्ण अंतर",
    legendVeryHighGap: "अत्यधिक उच्च अंतर",
    gapsHeading: "शहर और श्रेणी के अनुसार समग्र जुड़ाव अंतर",
    radarHeading: "सामुदायिक अवसर रडार",
    launchBtn: "सुझाया समुदाय शुरू करें",
    joinBtn: "समुदाय से जुड़ें",
    leaveBtn: "समुदाय छोड़ें",
    thCity: "शहर",
    thCategory: "श्रेणी",
    thDemand: "मांग स्तर",
    thActive: "सक्रिय समूह",
    thStatus: "स्थिति",
    statusUnmet: "अपूर्ण अंतर",
    statusCovered: "संतुलित",
    noMatches: "वर्तमान फ़िल्टर से कोई समुदाय मेल नहीं खाता।",
    categories: {
      international_students: "अंतरराष्ट्रीय छात्र",
      senior_digital: "वरिष्ठ डिजिटल सहायता",
      study_buddies: "अध्ययन साथी",
      remote_workers: "दूरस्थ कर्मचारी",
      peer_support: "सहकर्मी सहायता",
      language_exchange: "भाषा आदान-प्रदान",
      accessible_online: "सुलभ ऑनलाइन स्थान",
    },
  },
};

const es: LocaleDictionary = {
  code: "es",
  label: "Español",
  flag: "ES",
  tagline: "Inclusión comunitaria con privacidad",
  heroLineOne: "Encuentra tu comunidad",
  heroLineTwo: "sin perder tu privacidad",
  heroSubtitle:
    "INVISIBLE ayuda a estudiantes internacionales, personas mayores y trabajadores remotos a encontrar círculos locales mediante registros privados y mapas anónimos.",
  primaryCta: "Abrir espacio interactivo",
  modeIndividual: "Individual",
  modeOrganizer: "Organización",
  nav: {
    overview: "Resumen",
    matching: "Coincidencias",
    checkin: "Registro",
    radar: "Mapa inclusivo",
    hub: "Comunidades",
    charity: "Eventos benéficos",
    impact: "Impacto",
    privacy: "Privacidad",
  },
  map: {
    bannerTitle: "Mapa de Inclusión Comunitaria (Inteligencia k-Anónima)",
    suppressedLabel: "Cohortes pequeños ocultos",
    hideSidebar: "Ocultar barra",
    showSidebar: "Filtros y opciones",
    filtersHeading: "Búsqueda y filtros",
    searchPlaceholder: "Buscar estudio, mayores, español, tranquilo...",
    resetBtn: "Restablecer",
    supportNeed: "Tipo de apoyo",
    allNeeds: "Todas las necesidades",
    language: "Idioma",
    anyLanguage: "Cualquier idioma",
    format: "Formato",
    fmtAll: "Presencial y en línea",
    fmtInPerson: "Solo presencial",
    fmtOnline: "En línea / Híbrido",
    sortBy: "Ordenar por",
    sortRelevance: "IA y más acogedor",
    sortGap: "Mayor prioridad de brecha",
    sortActive: "Más grupos activos",
    accessibility: "Accesibilidad",
    accAnonymous: "Apto para anónimos",
    accWheelchair: "Accesible en silla de ruedas",
    accSenior: "Apto para mayores",
    accQuiet: "Tranquilo / sensorial",
    accScreenReader: "Compatible con lector de pantalla",
    highGapOnly: "Solo zonas de alta brecha",
    layerAll: "Todas las capas",
    layerGaps: "Brechas activas",
    layerJoined: "Unidos",
    mapStyle: "Estilo del mapa",
    styleEsri: "Calles (Esri World Street)",
    styleLight: "Claro (Esri Light Gray + Etiquetas)",
    styleDark: "Oscuro (Esri Dark Gray + Etiquetas)",
    styleSatellite: "Satélite (Esri World Imagery)",
    styleOsm: "OpenStreetMap (Gratis)",
    dropPin: "Soltar pin",
    dropPinActive: "Clic en el mapa...",
    recenter: "Centrar",
    mapView: "Vista de mapa",
    tableView: "Lista accesible",
    citySearchPlaceholder: "Busca cualquier ciudad del mundo para ayuda social...",
    locateBtn: "Ubicar en mapa",
    allCities: "Todas las ciudades",
    returnAllCities: "Todas las ciudades",
    legendJoined: "Comunidad unida",
    legendOpen: "Comunidad abierta",
    legendHighGap: "Brecha alta",
    legendVeryHighGap: "Brecha muy alta",
    gapsHeading: "Brechas de conexión agregadas por ciudad y categoría",
    radarHeading: "Radar de oportunidades comunitarias",
    launchBtn: "Lanzar comunidad sugerida",
    joinBtn: "Unirse",
    leaveBtn: "Salir",
    thCity: "Ciudad",
    thCategory: "Categoría",
    thDemand: "Banda de demanda",
    thActive: "Grupos activos",
    thStatus: "Estado",
    statusUnmet: "Brecha abierta",
    statusCovered: "Cubierta",
    noMatches: "Ninguna comunidad coincide con los filtros actuales.",
    categories: {
      international_students: "Estudiantes internacionales",
      senior_digital: "Ayuda digital para mayores",
      study_buddies: "Compañeros de estudio",
      remote_workers: "Trabajadores remotos",
      peer_support: "Apoyo entre iguales",
      language_exchange: "Intercambio de idiomas",
      accessible_online: "Espacios en línea accesibles",
    },
  },
};

const tr: LocaleDictionary = {
  code: "tr",
  label: "Türkçe",
  flag: "TR",
  tagline: "Gizlilik öncelikli topluluk kapsayıcılığı",
  heroLineOne: "Yeni bir şehirde ait ol",
  heroLineTwo: "kendini ifşa etmeden",
  heroSubtitle:
    "INVISIBLE, uluslararası öğrencilerin, yaşlıların ve uzaktan çalışanların gizli katılımlar ve anonim haritalarla güvenilir çevreler bulmasına yardımcı olur.",
  primaryCta: "Etkileşimli alanı aç",
  modeIndividual: "Bireysel",
  modeOrganizer: "Kuruluş / STK",
  nav: {
    overview: "Genel Bakış",
    matching: "Eşleşme",
    checkin: "Katılım",
    radar: "Kapsayıcılık Haritası",
    hub: "Topluluklar",
    charity: "Yardım Etkinlikleri",
    impact: "Etki",
    privacy: "Gizlilik",
  },
  map: {
    bannerTitle: "Topluluk Kapsayıcılık Haritası (k-Anonim Zekâ)",
    suppressedLabel: "Küçük gruplar gizlendi",
    hideSidebar: "Kenar çubuğunu gizle",
    showSidebar: "Filtreler ve Seçenekler",
    filtersHeading: "Arama ve Filtreler",
    searchPlaceholder: "Çalışma arkadaşı, yaşlı, Türkçe, sakin ara...",
    resetBtn: "Sıfırla",
    supportNeed: "Destek İhtiyacı",
    allNeeds: "Tüm İhtiyaçlar",
    language: "Dil",
    anyLanguage: "Herhangi Bir Dil",
    format: "Biçim",
    fmtAll: "Yüz yüze ve Çevrimiçi",
    fmtInPerson: "Sadece Yüz yüze",
    fmtOnline: "Çevrimiçi / Hibrit",
    sortBy: "Sırala",
    sortRelevance: "Yapay zeka ve misafirperver",
    sortGap: "En yüksek boşluk önceliği",
    sortActive: "En aktif gruplar",
    accessibility: "Erişilebilirlik",
    accAnonymous: "Anonim dostu",
    accWheelchair: "Tekerlekli sandalye erişimi",
    accSenior: "Yaşlı dostu",
    accQuiet: "Sakin / duyusal dostu",
    accScreenReader: "Ekran okuyucu uyumlu",
    highGapOnly: "Yalnızca yüksek boşluklu bölgeler",
    layerAll: "Tüm katmanlar",
    layerGaps: "Karşılanmayan boşluklar",
    layerJoined: "Katılınan",
    mapStyle: "Harita Stili",
    styleEsri: "Sokaklar (Esri World Street)",
    styleLight: "Açık (Esri Light Gray)",
    styleDark: "Koyu (Esri Dark Gray)",
    styleSatellite: "Uydu (Esri World Imagery)",
    styleOsm: "OpenStreetMap (Ücretsiz)",
    dropPin: "Pin bırak",
    dropPinActive: "Haritaya tıkla...",
    recenter: "Ortala",
    mapView: "Harita Görünümü",
    tableView: "Erişilebilir Liste",
    citySearchPlaceholder: "Sosyal destek için dünyada herhangi bir şehir arayın...",
    locateBtn: "Haritada Bul",
    allCities: "Tüm şehirler",
    returnAllCities: "Tüm şehirler",
    legendJoined: "Katılınan topluluk",
    legendOpen: "Açık topluluk",
    legendHighGap: "Yüksek boşluk",
    legendVeryHighGap: "Çok yüksek boşluk",
    gapsHeading: "Şehir ve kategoriye göre toplu bağlantı boşlukları",
    radarHeading: "Topluluk Fırsat Radarı",
    launchBtn: "Önerilen topluluğu başlat",
    joinBtn: "Topluluğa katıl",
    leaveBtn: "Topluluktan ayrıl",
    thCity: "Şehir",
    thCategory: "Kategori",
    thDemand: "Talep Bandı",
    thActive: "Aktif Gruplar",
    thStatus: "Durum",
    statusUnmet: "Açık boşluk",
    statusCovered: "Karşılandı",
    noMatches: "Mevcut filtrelere uyan topluluk yok.",
    categories: {
      international_students: "Uluslararası öğrenciler",
      senior_digital: "Yaşlılar için dijital yardım",
      study_buddies: "Çalışma arkadaşları",
      remote_workers: "Uzaktan çalışanlar",
      peer_support: "Akran desteği",
      language_exchange: "Dil değişimi",
      accessible_online: "Erişilebilir çevrimiçi alanlar",
    },
  },
};

const uk: LocaleDictionary = {
  code: "uk",
  label: "Українська",
  flag: "UK",
  tagline: "Інклюзія спільнот з пріоритетом приватності",
  heroLineOne: "Знаходьте своє коло в новому місті",
  heroLineTwo: "без розкриття особистості",
  heroSubtitle:
    "INVISIBLE допомагає міжнародним студентам, літнім людям та віддаленим працівникам знаходити дружні кола через приватні чекіни й анонімні карти.",
  primaryCta: "Відкрити інтерактивний простір",
  modeIndividual: "Приватна особа",
  modeOrganizer: "Організація / ГО",
  nav: {
    overview: "Огляд",
    matching: "Підбір",
    checkin: "Чек-ін",
    radar: "Карта інклюзії",
    hub: "Спільноти",
    charity: "Благодійні події",
    impact: "Вплив",
    privacy: "Приватність",
  },
  map: {
    bannerTitle: "Карта інклюзії спільноти (k-Анонімна аналітика)",
    suppressedLabel: "Малі групи приховані",
    hideSidebar: "Сховати панель",
    showSidebar: "Фільтри та параметри",
    filtersHeading: "Пошук і фільтри",
    searchPlaceholder: "Шукати навчання, літні, тихо...",
    resetBtn: "Скинути",
    supportNeed: "Потреба підтримки",
    allNeeds: "Усі потреби",
    language: "Мова",
    anyLanguage: "Будь-яка мова",
    format: "Формат",
    fmtAll: "Офлайн і онлайн",
    fmtInPerson: "Лише офлайн",
    fmtOnline: "Онлайн / Гібрид",
    sortBy: "Сортувати",
    sortRelevance: "ШІ-підбір і привітність",
    sortGap: "Найвищий пріоритет прогалини",
    sortActive: "Найактивніші групи",
    accessibility: "Доступність",
    accAnonymous: "Дружньо до анонімності",
    accWheelchair: "Доступно для візків",
    accSenior: "Дружньо до літніх",
    accQuiet: "Тихо / сенсорно-дружньо",
    accScreenReader: "Сумісно зі зчитувачем екрана",
    highGapOnly: "Лише зони з великою прогалиною",
    layerAll: "Усі шари",
    layerGaps: "Прогалини",
    layerJoined: "Приєднані",
    mapStyle: "Стиль карти",
    styleEsri: "Вулиці (Esri World Street)",
    styleLight: "Світла (Esri Light Gray)",
    styleDark: "Темна (Esri Dark Gray)",
    styleSatellite: "Супутник (Esri World Imagery)",
    styleOsm: "OpenStreetMap (Безкоштовно)",
    dropPin: "Поставити мітку",
    dropPinActive: "Натисніть на карту...",
    recenter: "Центрувати",
    mapView: "Вид карти",
    tableView: "Доступний список",
    citySearchPlaceholder: "Шукайте будь-яке місто світу для соціальної допомоги...",
    locateBtn: "Знайти на карті",
    allCities: "Усі міста",
    returnAllCities: "Усі міста",
    legendJoined: "Ваша спільнота",
    legendOpen: "Відкрита спільнота",
    legendHighGap: "Висока прогалина",
    legendVeryHighGap: "Дуже висока прогалина",
    gapsHeading: "Узагальнені прогалини за містами та категоріями",
    radarHeading: "Радар можливостей спільнот",
    launchBtn: "Запустити запропоновану спільноту",
    joinBtn: "Приєднатися",
    leaveBtn: "Вийти",
    thCity: "Місто",
    thCategory: "Категорія",
    thDemand: "Рівень попиту",
    thActive: "Активні групи",
    thStatus: "Статус",
    statusUnmet: "Відкрита прогалина",
    statusCovered: "Покрито",
    noMatches: "Жодна спільнота не відповідає поточним фільтрам.",
    categories: {
      international_students: "Міжнародні студенти",
      senior_digital: "Цифрова допомога літнім",
      study_buddies: "Партнери для навчання",
      remote_workers: "Віддалені працівники",
      peer_support: "Взаємна підтримка",
      language_exchange: "Мовний обмін",
      accessible_online: "Доступні онлайн-простори",
    },
  },
};

const EU_LOCALES = buildEuLocaleDictionaries(en);

export const LOCALES: Record<AppLocale, LocaleDictionary> = {
  en,
  de,
  hi,
  es,
  tr,
  uk,
  ...EU_LOCALES,
};
