/**
 * Generalized, deterministic, explainable semantic matching primitives for INVISIBLE (Demo Mode parity).
 * Mirrors backend/services/semantic.py.
 */

const STOP_WORDS = new Set([
  "a", "about", "all", "am", "an", "and", "any", "are", "as", "at",
  "be", "been", "being", "but", "by", "can", "do", "for", "from",
  "get", "good", "group", "groups", "have", "help", "helping", "how",
  "i", "in", "interested", "into", "is", "it", "just", "like", "looking",
  "make", "me", "meet", "more", "my", "near", "need", "of", "on", "or",
  "our", "out", "people", "some", "someone", "something", "that", "the",
  "their", "them", "there", "these", "this", "to", "up", "us", "want",
  "we", "who", "with", "would", "you", "your",
]);

const ROOT_OVERRIDES: Record<string, string> = {
  acting: "act",
  aerobics: "aerobic",
  athletics: "athlet",
  baking: "bake",
  biking: "bike",
  chess: "chess",
  coaching: "coach",
  coders: "code",
  coding: "code",
  composting: "compost",
  cooking: "cook",
  crafts: "craft",
  crafting: "craft",
  cycling: "cycle",
  dancing: "dance",
  drawing: "draw",
  filmmaking: "film",
  fitness: "fit",
  gardening: "garden",
  hiking: "hike",
  jamming: "jam",
  jogging: "jog",
  knitting: "knit",
  learning: "learn",
  mentoring: "mentor",
  mentorship: "mentor",
  mindfulness: "mindful",
  networking: "network",
  painting: "paint",
  photographers: "photo",
  photography: "photo",
  photos: "photo",
  programming: "program",
  reading: "read",
  recycling: "recycl",
  robotics: "robot",
  running: "run",
  runners: "run",
  singers: "sing",
  singing: "sing",
  sketching: "sketch",
  speaking: "speak",
  sports: "sport",
  studying: "study",
  swimming: "swim",
  teaching: "teach",
  trekking: "trek",
  tutoring: "tutor",
  volunteering: "volunteer",
  volunteers: "volunteer",
  walking: "walk",
  walkers: "walk",
  writing: "write",
};

const SUFFIXES: [string, string][] = [
  ["ational", "ate"],
  ["ization", "ize"],
  ["iveness", "ive"],
  ["fulness", "ful"],
  ["lessly", "less"],
  ["ities", "ity"],
  ["ing", ""],
  ["ied", "y"],
  ["ies", "y"],
  ["ers", "er"],
  ["ment", ""],
  ["ness", ""],
  ["tion", "t"],
  ["sion", "s"],
  ["able", ""],
  ["ible", ""],
  ["ally", ""],
  ["ful", ""],
  ["ist", ""],
  ["ism", ""],
  ["ity", ""],
  ["ous", ""],
  ["ive", ""],
  ["ed", ""],
  ["es", ""],
  ["ly", ""],
  ["er", ""],
  ["s", ""],
];

export function stemToken(word: string): string {
  const w = word.toLowerCase().trim();
  if (!w) return "";
  if (w in ROOT_OVERRIDES) return ROOT_OVERRIDES[w];
  if (w.length <= 3) return w;

  for (const [suffix, repl] of SUFFIXES) {
    if (w.endsWith(suffix) && w.length - suffix.length >= 3) {
      let stem = w.slice(0, w.length - suffix.length) + repl;
      if (
        stem.length >= 3 &&
        stem[stem.length - 1] === stem[stem.length - 2] &&
        !["l", "s", "z"].includes(stem[stem.length - 1])
      ) {
        stem = stem.slice(0, -1);
      }
      return stem;
    }
  }
  return w;
}

export interface ExtractedText {
  phrases: Set<string>;
  tokens: Set<string>;
  stems: Set<string>;
  bigrams: Set<string>;
}

export function extractTextFeatures(raw?: string | null): ExtractedText {
  const phrases = new Set<string>();
  const tokens = new Set<string>();
  const stems = new Set<string>();
  const bigrams = new Set<string>();
  if (!raw) return { phrases, tokens, stems, bigrams };

  for (const part of raw.split(/[,;|\n.!?]+/)) {
    const cleaned = part.trim().toLowerCase().replace(/\s+/g, " ");
    if (!cleaned) continue;
    phrases.add(cleaned);

    const words = (cleaned.match(/[a-z0-9]+/g) || []).filter(
      (w) => w.length >= 2 && !STOP_WORDS.has(w)
    );
    const partStems: string[] = [];
    for (const w of words) {
      tokens.add(w);
      const s = stemToken(w);
      if (s) {
        stems.add(s);
        partStems.push(s);
      }
    }
    for (let i = 0; i < words.length - 1; i++) {
      bigrams.add(`${words[i]} ${words[i + 1]}`);
      bigrams.add(`${partStems[i]} ${partStems[i + 1]}`);
    }
  }

  return { phrases, tokens, stems, bigrams };
}

interface ConceptNode {
  id: string;
  label: string;
  terms: string[];
  parent?: string;
  related?: [string, number][];
}

const CONCEPT_NODES: ConceptNode[] = [
  {
    id: "sports",
    label: "Sports & Athletics",
    terms: ["sport", "sports", "athletics", "athlete", "game", "games", "team", "tournament", "league", "coaching", "coach", "outdoor game", "team sport", "indoor sport", "recreation", "play"],
    related: [["fitness", 0.55], ["casual_meetups", 0.35]],
  },
  {
    id: "cricket",
    label: "Cricket",
    parent: "sports",
    terms: ["cricket", "cricketer", "batting", "bowling", "wicket", "pitch", "nets", "box cricket", "leather ball", "tennis ball"],
  },
  {
    id: "football_soccer",
    label: "Football & Soccer",
    parent: "sports",
    terms: ["football", "soccer", "futsal", "goalkeeper", "striker", "turf", "kickoff"],
  },
  {
    id: "racket_sports",
    label: "Badminton, Tennis & Racket Sports",
    parent: "sports",
    terms: ["badminton", "tennis", "table tennis", "ping pong", "squash", "pickleball", "shuttle", "racket", "racquet", "doubles", "court"],
  },
  {
    id: "court_field_sports",
    label: "Basketball, Volleyball & Field Sports",
    parent: "sports",
    terms: ["basketball", "volleyball", "hockey", "kabaddi", "baseball", "rugby", "handball", "hoops", "swimming", "swim", "pool", "skating", "martial art", "karate", "taekwondo"],
  },
  {
    id: "music",
    label: "Music & Audio",
    terms: ["music", "musical", "musician", "song", "songs", "melody", "rhythm", "concert", "jam", "jamming", "acoustic", "classical", "indie", "band", "orchestra", "sound"],
    related: [["arts", 0.45], ["casual_meetups", 0.3]],
  },
  {
    id: "singing",
    label: "Singing & Vocals",
    parent: "music",
    terms: ["sing", "singing", "singer", "vocal", "vocals", "choir", "karaoke", "humming", "open mic"],
  },
  {
    id: "instruments",
    label: "Guitar, Piano & Instruments",
    parent: "music",
    terms: ["guitar", "piano", "keyboard", "drums", "drum", "percussion", "violin", "flute", "sitar", "tabla", "ukulele", "bass", "instrumental", "instrument", "instruments"],
  },
  {
    id: "performing_arts",
    label: "Dance, Theater & Performance",
    parent: "music",
    terms: ["dance", "dancing", "dancer", "theater", "theatre", "drama", "acting", "actor", "stage", "improv", "comedy", "standup"],
    related: [["arts", 0.5]],
  },
  {
    id: "technology",
    label: "Technology & Computing",
    terms: ["tech", "technology", "computing", "computer", "computers", "software", "hardware", "digital", "innovation", "hackathon", "open source", "stem", "engineering", "engineer"],
    related: [["education", 0.35], ["career_coworking", 0.4]],
  },
  {
    id: "coding_web",
    label: "Coding & Software Development",
    parent: "technology",
    terms: ["code", "coding", "coder", "program", "programming", "developer", "dev", "web development", "web", "frontend", "backend", "fullstack", "app", "mobile app", "python", "javascript", "typescript", "react", "java", "cloud", "cybersecurity"],
  },
  {
    id: "ai_robotics",
    label: "AI, Data & Robotics",
    parent: "technology",
    terms: ["ai", "artificial intelligence", "machine learning", "ml", "data science", "analytics", "robot", "robotics", "electronics", "iot", "arduino", "raspberry", "automation"],
  },
  {
    id: "arts",
    label: "Arts & Creative Expression",
    terms: ["art", "arts", "artist", "artistic", "creative", "creativity", "studio", "gallery", "museum", "design", "visual", "aesthetic"],
    related: [["music", 0.4], ["casual_meetups", 0.3]],
  },
  {
    id: "painting_sketching",
    label: "Painting, Drawing & Illustration",
    parent: "arts",
    terms: ["paint", "painting", "painter", "sketch", "sketching", "draw", "drawing", "illustration", "watercolor", "acrylic", "oil painting", "canvas", "calligraphy", "doodle"],
  },
  {
    id: "photography_film",
    label: "Photography & Filmmaking",
    parent: "arts",
    terms: ["photo", "photography", "photographer", "camera", "portrait", "street photography", "photowalk", "film", "filmmaking", "cinema", "video", "editing"],
  },
  {
    id: "crafts_diy",
    label: "Crafts, Pottery & DIY",
    parent: "arts",
    terms: ["craft", "crafts", "diy", "pottery", "ceramics", "clay", "origami", "knitting", "crochet", "sewing", "handmade", "sculpt", "woodworking"],
  },
  {
    id: "fitness",
    label: "Fitness, Movement & Wellness",
    terms: ["fit", "fitness", "exercise", "workout", "health", "healthy", "active", "movement", "wellness", "stamina", "wellbeing"],
    related: [["sports", 0.55]],
  },
  {
    id: "gym_yoga",
    label: "Gym, Yoga & Mindfulness",
    parent: "fitness",
    terms: ["gym", "strength", "weights", "calisthenics", "yoga", "pranayama", "meditation", "mindful", "mindfulness", "pilates", "stretching", "aerobics", "zumba", "breathwork"],
    related: [["peer_support", 0.35]],
  },
  {
    id: "running_cycling_hiking",
    label: "Running, Cycling, Walking & Hiking",
    parent: "fitness",
    terms: ["run", "running", "runner", "jog", "jogging", "marathon", "5k", "cycle", "cycling", "bike", "biking", "hike", "hiking", "trek", "trekking", "trail", "walk", "walking", "stroll", "park", "outdoor", "outdoors", "nature", "travel", "travelling", "traveling", "backpacking", "trip", "trips"],
    related: [["sports", 0.4]],
  },
  {
    id: "education",
    label: "Education & Learning",
    terms: ["education", "educational", "learn", "learning", "knowledge", "academic", "school", "college", "university", "student", "students", "workshop", "skill", "skills"],
    related: [["volunteering", 0.3], ["technology", 0.25]],
  },
  {
    id: "study_tutoring",
    label: "Study Groups, Tutoring & Mentorship",
    parent: "education",
    terms: ["study", "studying", "tutor", "tutoring", "mentor", "mentoring", "mentorship", "homework", "exam", "prep", "math", "science", "research", "peer", "buddy", "library"],
  },
  {
    id: "reading_writing",
    label: "Reading, Book Clubs & Writing",
    parent: "education",
    terms: ["read", "reading", "book", "books", "book club", "literature", "novel", "poetry", "poem", "write", "writing", "storytelling", "journalism", "debate", "public speaking", "toastmasters"],
    related: [["casual_meetups", 0.4], ["arts", 0.35]],
  },
  {
    id: "languages_newcomer",
    label: "Language Practice & Newcomer Welcome",
    terms: ["language", "languages", "bilingual", "english", "hindi", "german", "french", "spanish", "japanese", "speak", "speaking", "conversation", "converse", "tandem", "fluent", "practice", "newcomer", "new in town", "arrived", "moved", "international", "abroad", "orientation", "anmeldung", "registration", "settled"],
    related: [["education", 0.45], ["casual_meetups", 0.45]],
  },
  {
    id: "volunteering",
    label: "Volunteering & Social Impact",
    terms: ["volunteer", "volunteering", "ngo", "charity", "nonprofit", "community service", "service", "social impact", "cause", "give back", "donate", "donation", "drive", "relief", "support"],
    related: [["casual_meetups", 0.25]],
  },
  {
    id: "ngo_mutual_aid",
    label: "Community Care, Food & Education Drives",
    parent: "volunteering",
    terms: ["mutual aid", "food", "pantry", "ration", "clothing", "winter", "warmth", "shelter", "blood", "health camp", "underprivileged", "children", "youth", "literacy", "neighborhood", "neighbor", "aid", "care", "essentials"],
  },
  {
    id: "environment_climate",
    label: "Environment, Sustainability & Animal Welfare",
    parent: "volunteering",
    terms: ["environment", "environmental", "climate", "sustainability", "sustainable", "cleanup", "clean up", "tree", "trees", "plantation", "forest", "recycl", "recycling", "zero waste", "river", "animal", "animals", "stray", "rescue", "wildlife"],
  },
  {
    id: "elder_accessibility",
    label: "Senior Support & Digital Accessibility",
    parent: "volunteering",
    terms: ["accessible", "accessibility", "elder", "elderly", "senior", "seniors", "older", "grandfather", "grandmother", "grandparent", "grandparents", "smartphone", "portal", "telehealth", "screen reader", "lowvision", "neurodivergent", "sign language", "braille", "digital literacy", "inclusive"],
    related: [["technology", 0.35]],
  },
  {
    id: "social",
    label: "Social Connection & Community Circles",
    terms: ["social", "connection", "connect", "community", "friends", "friendship", "belonging", "companionship", "together", "circle", "gathering"],
  },
  {
    id: "casual_meetups",
    label: "Meetups, Hobby Groups & Discussion Circles",
    parent: "social",
    terms: ["meetup", "meetups", "hangout", "coffee", "chai", "tea", "discussion", "talk", "hobby", "hobbies", "trivia", "weekend", "board game", "board games", "chess", "carrom", "tabletop", "quiz", "gaming", "gamer", "esports", "video game", "video games"],
  },
  {
    id: "peer_support",
    label: "Peer Support & Emotional Wellbeing",
    parent: "social",
    terms: ["lonely", "loneliness", "isolated", "isolation", "listen", "listening", "mental health", "mental wellness", "emotional", "empathy", "caregiver", "parenting", "grief", "calm", "safe space", "peer support"],
    related: [["fitness", 0.35]],
  },
  {
    id: "career_coworking",
    label: "Coworking, Remote Work & Career",
    terms: ["cowork", "coworking", "remote", "wfh", "freelance", "freelancer", "startup", "entrepreneur", "entrepreneurship", "career", "resume", "interview", "focus", "quiet", "silent", "desk", "solo"],
    related: [["technology", 0.4]],
  },
  {
    id: "cooking_gardening",
    label: "Cooking, Baking & Urban Gardening",
    terms: ["cook", "cooking", "bake", "baking", "recipe", "recipes", "culinary", "kitchen", "vegan", "nutrition", "garden", "gardening", "plant", "plants", "compost", "terrace", "urban farming"],
    related: [["environment_climate", 0.35]],
  },
];

const NODE_BY_ID = new Map<string, ConceptNode>(CONCEPT_NODES.map((n) => [n.id, n]));
const CHILDREN_BY_ID = new Map<string, string[]>();
const NODE_STEMS = new Map<string, Set<string>>();
const NODE_PHRASES = new Map<string, Set<string>>();

for (const n of CONCEPT_NODES) {
  CHILDREN_BY_ID.set(n.id, []);
  const sSet = new Set<string>();
  const pSet = new Set<string>();
  for (const term of n.terms) {
    if (term.includes(" ")) {
      pSet.add(term);
    } else {
      sSet.add(term);
      const st = stemToken(term);
      if (st) sSet.add(st);
    }
  }
  NODE_STEMS.set(n.id, sSet);
  NODE_PHRASES.set(n.id, pSet);
}
for (const n of CONCEPT_NODES) {
  if (n.parent && CHILDREN_BY_ID.has(n.parent)) {
    CHILDREN_BY_ID.get(n.parent)!.push(n.id);
  }
}

export interface SemanticProfile {
  text: ExtractedText;
  directHits: Map<string, string[]>;
  vector: Map<string, number>;
}

export function buildSemanticProfile(features: ExtractedText): SemanticProfile {
  const directHits = new Map<string, string[]>();
  const rawWeights = new Map<string, number>();

  const combinedTokens = new Set([...features.tokens, ...features.stems]);
  const combinedPhrases = Array.from(new Set([...features.phrases, ...features.bigrams]));

  for (const node of CONCEPT_NODES) {
    const cues: string[] = [];
    const nodeStems = NODE_STEMS.get(node.id)!;
    for (const tok of combinedTokens) {
      if (nodeStems.has(tok)) cues.push(tok);
    }
    for (const phrase of NODE_PHRASES.get(node.id)!) {
      if (combinedPhrases.some((p) => p.includes(phrase))) {
        cues.push(phrase);
      }
    }
    if (cues.length > 0) {
      const uniqueCues = Array.from(new Set(cues)).sort();
      directHits.set(node.id, uniqueCues);
      rawWeights.set(node.id, Math.min(1.4, 0.9 + 0.15 * uniqueCues.length));
    }
  }

  const vector = new Map<string, number>(rawWeights);
  for (const [cid, weight] of rawWeights.entries()) {
    const node = NODE_BY_ID.get(cid)!;
    if (node.parent) {
      vector.set(node.parent, Math.max(vector.get(node.parent) || 0, weight * 0.85));
    }
    for (const childId of CHILDREN_BY_ID.get(cid) || []) {
      vector.set(childId, Math.max(vector.get(childId) || 0, weight * 0.65));
    }
    for (const [relId, relWeight] of node.related || []) {
      vector.set(relId, Math.max(vector.get(relId) || 0, weight * relWeight * 0.6));
    }
  }

  return { text: features, directHits, vector };
}

function cosineSim(a: Map<string, number>, b: Map<string, number>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const v of a.values()) normA += v * v;
  for (const v of b.values()) normB += v * v;
  for (const [k, va] of a.entries()) {
    const vb = b.get(k);
    if (vb !== undefined) dot += va * vb;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : Math.min(1, dot / denom);
}

function charNgramSim(stemsA: Set<string>, stemsB: Set<string>): number {
  const build = (stems: Set<string>) => {
    const m = new Map<string, number>();
    for (const s of stems) {
      if (s.length < 4) continue;
      const padded = `^${s}$`;
      for (let i = 0; i <= padded.length - 3; i++) {
        const g = padded.slice(i, i + 3);
        m.set(g, (m.get(g) || 0) + 1);
      }
    }
    return m;
  };
  return cosineSim(build(stemsA), build(stemsB));
}

export function computeSemanticAlignment(
  userSem: SemanticProfile,
  targetSem: SemanticProfile
): { similarity: number; reasons: string[] } {
  const reasons: string[] = [];
  const conceptSim = cosineSim(userSem.vector, targetSem.vector);

  const stemOverlap = Array.from(userSem.text.stems).filter((s) =>
    targetSem.text.stems.has(s)
  );
  const bigramOverlap = Array.from(userSem.text.bigrams).filter((b) =>
    targetSem.text.bigrams.has(b)
  );

  let stemSim = 0;
  if (stemOverlap.length > 0 && userSem.text.stems.size > 0 && targetSem.text.stems.size > 0) {
    const denom = Math.sqrt(userSem.text.stems.size * targetSem.text.stems.size);
    stemSim = Math.min(1, (stemOverlap.length + 0.5 * bigramOverlap.length) / Math.max(1, denom));
  }

  let ngramSim = 0;
  if (conceptSim < 0.15 && stemSim < 0.15) {
    const uWords = Array.from(new Set([...userSem.text.tokens, ...userSem.text.stems])).filter((w) => w.length >= 4);
    const tWords = Array.from(new Set([...targetSem.text.tokens, ...targetSem.text.stems])).filter((w) => w.length >= 4);
    const hasSubword = uWords.some((uw) => tWords.some((tw) => uw.includes(tw) || tw.includes(uw)));
    if (hasSubword) {
      ngramSim = 0.55;
    } else {
      const rawNgram = charNgramSim(userSem.text.stems, targetSem.text.stems);
      if (rawNgram >= 0.48) ngramSim = rawNgram * 0.65;
    }
  }

  const combined = Math.min(1, Math.max(conceptSim, stemSim * 0.9, ngramSim));

  const sharedConcepts = Array.from(userSem.vector.keys())
    .filter((k) => targetSem.vector.has(k))
    .sort((a, b) => (targetSem.vector.get(b)! * userSem.vector.get(b)!) - (targetSem.vector.get(a)! * userSem.vector.get(a)!));

  if (sharedConcepts.length > 0) {
    const topCid = sharedConcepts[0];
    const topLabel = NODE_BY_ID.get(topCid)!.label;
    let uCues = userSem.directHits.get(topCid) || [];
    let tCues = targetSem.directHits.get(topCid) || [];

    if (uCues.length === 0) {
      for (const [cid, cues] of userSem.directHits.entries()) {
        const node = NODE_BY_ID.get(cid)!;
        if (node.parent === topCid || (node.related || []).some(([r]) => r === topCid)) {
          uCues = cues;
          break;
        }
      }
    }
    if (tCues.length === 0) {
      for (const [cid, cues] of targetSem.directHits.entries()) {
        const node = NODE_BY_ID.get(cid)!;
        if (node.parent === topCid || (node.related || []).some(([r]) => r === topCid)) {
          tCues = cues;
          break;
        }
      }
    }

    if (uCues.length > 0 && tCues.length > 0 && uCues[0] !== tCues[0]) {
      reasons.push(`Intent alignment in ${topLabel} (${uCues[0]} ↔ ${tCues[0]})`);
    } else if (uCues.length > 0 || tCues.length > 0) {
      const sample = (uCues.length > 0 ? uCues : tCues).slice(0, 2);
      reasons.push(`Intent alignment in ${topLabel} (${sample.join(", ")})`);
    }
  } else if (ngramSim > 0) {
    reasons.push("Related topic similarity across your stated interests");
  }

  return { similarity: combined, reasons };
}

const CITY_REGIONS: [string, Set<string>][] = [
  ["NCR", new Set(["delhi", "new delhi", "noida", "greater noida", "ghaziabad", "gurugram", "gurgaon", "faridabad"])],
  ["Mumbai Metropolitan Region", new Set(["mumbai", "navi mumbai", "thane", "kalyan", "vasai"])],
  ["Pune Metropolitan Region", new Set(["pune", "pimpri", "pimpri-chinchwad"])],
  ["Bengaluru Region", new Set(["bengaluru", "bangalore", "whitefield"])],
  ["Hyderabad Region", new Set(["hyderabad", "secunderabad"])],
  ["Munich Region", new Set(["munich", "munchen", "garching"])],
  ["Berlin Region", new Set(["berlin", "potsdam"])],
];

function findRegion(cityNorm: string): string | null {
  for (const [region, members] of CITY_REGIONS) {
    if (members.has(cityNorm)) return region;
  }
  return null;
}

export function scoreLocation(
  userCity: string,
  targetCity?: string | null
): { score: number; reason: string | null } {
  if (!targetCity || !targetCity.trim()) {
    return { score: 5, reason: "Flexible or online-friendly location" };
  }
  const cleanTarget = targetCity.trim().replace(/\s+/g, " ");
  const normTarget = cleanTarget.toLowerCase();

  if (!userCity) {
    return { score: 0, reason: `Located in ${cleanTarget}` };
  }
  if (normTarget === userCity) {
    return { score: 25, reason: `Located in your preferred city (${cleanTarget})` };
  }
  const uReg = findRegion(userCity);
  const tReg = findRegion(normTarget);
  if (uReg && uReg === tReg) {
    return { score: 12, reason: `Nearby city in ${uReg} (${cleanTarget})` };
  }
  return {
    score: 0,
    reason: `Other city (${cleanTarget}) — matched on strong interest alignment`,
  };
}

export function scoreEventLocation(
  userCity: string,
  userCityDisplay: string,
  eventLocation?: string | null
): { score: number; reason: string | null } {
  if (!eventLocation || !eventLocation.trim()) return { score: 0, reason: null };
  const locLower = eventLocation.trim().toLowerCase();
  if (!userCity) return { score: 0, reason: `Location: ${eventLocation.trim()}` };
  if (locLower.includes(userCity)) {
    return { score: 25, reason: `Happening in ${userCityDisplay || userCity}` };
  }
  const uReg = findRegion(userCity);
  if (uReg) {
    const entry = CITY_REGIONS.find(([r]) => r === uReg);
    if (entry && Array.from(entry[1]).some((m) => locLower.includes(m))) {
      return { score: 12, reason: `Nearby in ${uReg} (${eventLocation.trim()})` };
    }
  }
  return {
    score: 0,
    reason: `Other city (${eventLocation.trim()}) — strong interest alignment`,
  };
}
