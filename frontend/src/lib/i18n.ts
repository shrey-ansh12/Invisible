import { AppLocale } from "./types";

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
    impact: string;
    privacy: string;
  };
}

export const LOCALES: Record<AppLocale, LocaleDictionary> = {
  en: {
    code: "en",
    label: "English",
    flag: "EN",
    tagline: "One world. No one invisible.",
    heroLineOne: "Find the community",
    heroLineTwo: "that fits your need",
    heroSubtitle:
      "Start from your need, not the group. INVISIBLE connects you with trusted local circles through private check ins, clear match reasons, and anonymous city gap maps.",
    primaryCta: "Open interactive workspace",
    modeIndividual: "Individual",
    modeOrganizer: "Organizer",
    nav: {
      overview: "Overview",
      matching: "Matching",
      checkin: "Check in",
      radar: "Inclusion map",
      hub: "Communities",
      impact: "Impact",
      privacy: "Privacy",
    },
  },
  de: {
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
      impact: "Wirkung",
      privacy: "Datenschutz",
    },
  },
  hi: {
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
      impact: "प्रभाव",
      privacy: "गोपनीयता",
    },
  },
  es: {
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
      impact: "Impacto",
      privacy: "Privacidad",
    },
  },
};
