"""
Generalized, deterministic, explainable semantic matching primitives for INVISIBLE.

Combines:
1. Lightweight morphological stemming + multi-word phrase & bigram extraction.
2. A hierarchical multi-domain Concept Graph (parent <-> child + related edges)
   that propagates semantic activation across broad categories, synonyms,
   and specific activities (e.g. Sports <-> Cricket, Music <-> Guitar,
   Technology <-> Web Development / AI, Arts <-> Sketching, etc.).
3. Character n-gram + stemmed-token cosine similarity as a zero-hardcoding fallback
   for unseen or future categories (e.g. Astrophotography, Beekeeping, Podcasting).
4. Separate regional location & availability scoring that never silently hides
   strong interest matches.
"""

from __future__ import annotations

from dataclasses import dataclass
import math
import re

_STOP_WORDS = {
    "a",
    "about",
    "all",
    "am",
    "an",
    "and",
    "any",
    "are",
    "as",
    "at",
    "be",
    "been",
    "being",
    "but",
    "by",
    "can",
    "do",
    "for",
    "from",
    "get",
    "good",
    "group",
    "groups",
    "have",
    "help",
    "helping",
    "how",
    "i",
    "in",
    "interested",
    "into",
    "is",
    "it",
    "just",
    "like",
    "looking",
    "make",
    "me",
    "meet",
    "more",
    "my",
    "near",
    "need",
    "of",
    "on",
    "or",
    "our",
    "out",
    "people",
    "some",
    "someone",
    "something",
    "that",
    "the",
    "their",
    "them",
    "there",
    "these",
    "this",
    "to",
    "up",
    "us",
    "want",
    "we",
    "who",
    "with",
    "would",
    "you",
    "your",
}

_ROOT_OVERRIDES = {
    "acting": "act",
    "aerobics": "aerobic",
    "athletics": "athlet",
    "baking": "bake",
    "biking": "bike",
    "chess": "chess",
    "coaching": "coach",
    "coders": "code",
    "coding": "code",
    "composting": "compost",
    "cooking": "cook",
    "crafts": "craft",
    "crafting": "craft",
    "cycling": "cycle",
    "dancing": "dance",
    "drawing": "draw",
    "filmmaking": "film",
    "fitness": "fit",
    "gardening": "garden",
    "hiking": "hike",
    "jamming": "jam",
    "jogging": "jog",
    "knitting": "knit",
    "learning": "learn",
    "mentoring": "mentor",
    "mentorship": "mentor",
    "mindfulness": "mindful",
    "networking": "network",
    "painting": "paint",
    "photographers": "photo",
    "photography": "photo",
    "photos": "photo",
    "programming": "program",
    "reading": "read",
    "recycling": "recycl",
    "robotics": "robot",
    "running": "run",
    "runners": "run",
    "singers": "sing",
    "singing": "sing",
    "sketching": "sketch",
    "speaking": "speak",
    "sports": "sport",
    "studying": "study",
    "swimming": "swim",
    "teaching": "teach",
    "trekking": "trek",
    "tutoring": "tutor",
    "volunteering": "volunteer",
    "volunteers": "volunteer",
    "walking": "walk",
    "walkers": "walk",
    "writing": "write",
}


def stem_token(word: str) -> str:
    """Return a deterministic normalized root for an English token."""
    w = word.lower().strip()
    if not w:
        return ""
    if w in _ROOT_OVERRIDES:
        return _ROOT_OVERRIDES[w]
    if len(w) <= 3:
        return w
    for suffix, repl in (
        ("ational", "ate"),
        ("ization", "ize"),
        ("iveness", "ive"),
        ("fulness", "ful"),
        ("lessly", "less"),
        ("ities", "ity"),
        ("ing", ""),
        ("ied", "y"),
        ("ies", "y"),
        ("ers", "er"),
        ("ment", ""),
        ("ness", ""),
        ("tion", "t"),
        ("sion", "s"),
        ("able", ""),
        ("ible", ""),
        ("ally", ""),
        ("ful", ""),
        ("ist", ""),
        ("ism", ""),
        ("ity", ""),
        ("ous", ""),
        ("ive", ""),
        ("ed", ""),
        ("es", ""),
        ("ly", ""),
        ("er", ""),
        ("s", ""),
    ):
        if w.endswith(suffix) and len(w) - len(suffix) >= 3:
            stem = w[: -len(suffix)] + repl
            if len(stem) >= 3 and stem[-1] == stem[-2] and stem[-1] not in ("l", "s", "z"):
                stem = stem[:-1]
            return stem
    return w


@dataclass(frozen=True)
class ExtractedText:
    phrases: set[str]
    tokens: set[str]
    stems: set[str]
    bigrams: set[str]


def extract_text_features(raw: str | None) -> ExtractedText:
    """Normalize text into phrases, word tokens, stemmed roots, and bigrams."""
    if not raw:
        return ExtractedText(set(), set(), set(), set())

    phrases: set[str] = set()
    tokens: set[str] = set()
    stems: set[str] = set()
    bigrams: set[str] = set()

    for part in re.split(r"[,;|\n.!?]+", raw):
        cleaned = " ".join(part.strip().lower().split())
        if not cleaned:
            continue
        phrases.add(cleaned)
        words = [
            w
            for w in re.findall(r"[a-z0-9]+", cleaned)
            if len(w) >= 2 and w not in _STOP_WORDS
        ]
        part_stems: list[str] = []
        for w in words:
            tokens.add(w)
            s = stem_token(w)
            if s:
                stems.add(s)
                part_stems.append(s)
        for i in range(len(words) - 1):
            bigrams.add(f"{words[i]} {words[i + 1]}")
            bigrams.add(f"{part_stems[i]} {part_stems[i + 1]}")

    return ExtractedText(phrases=phrases, tokens=tokens, stems=stems, bigrams=bigrams)


@dataclass(frozen=True)
class ConceptNode:
    id: str
    label: str
    terms: frozenset[str]
    parent: str | None = None
    related: tuple[tuple[str, float], ...] = ()


# Hierarchical, extensible multi-domain concept graph.
# Any domain can have a parent (broad category -> specific activity) and
# weighted cross-links (related domains).
_CONCEPT_NODES: tuple[ConceptNode, ...] = (
    # --- SPORTS & ATHLETICS ---
    ConceptNode(
        id="sports",
        label="Sports & Athletics",
        terms=frozenset(
            {
                "sport",
                "sports",
                "athletics",
                "athlete",
                "game",
                "games",
                "team",
                "tournament",
                "league",
                "coaching",
                "coach",
                "outdoor game",
                "team sport",
                "indoor sport",
                "recreation",
                "play",
            }
        ),
        related=(("fitness", 0.55), ("casual_meetups", 0.35)),
    ),
    ConceptNode(
        id="cricket",
        label="Cricket",
        parent="sports",
        terms=frozenset(
            {
                "cricket",
                "cricketer",
                "batting",
                "bowling",
                "wicket",
                "pitch",
                "nets",
                "box cricket",
                "leather ball",
                "tennis ball",
            }
        ),
    ),
    ConceptNode(
        id="football_soccer",
        label="Football & Soccer",
        parent="sports",
        terms=frozenset(
            {
                "football",
                "soccer",
                "futsal",
                "goalkeeper",
                "striker",
                "turf",
                "kickoff",
            }
        ),
    ),
    ConceptNode(
        id="racket_sports",
        label="Badminton, Tennis & Racket Sports",
        parent="sports",
        terms=frozenset(
            {
                "badminton",
                "tennis",
                "table tennis",
                "ping pong",
                "squash",
                "pickleball",
                "shuttle",
                "racket",
                "racquet",
                "doubles",
                "court",
            }
        ),
    ),
    ConceptNode(
        id="court_field_sports",
        label="Basketball, Volleyball & Field Sports",
        parent="sports",
        terms=frozenset(
            {
                "basketball",
                "volleyball",
                "hockey",
                "kabaddi",
                "baseball",
                "rugby",
                "handball",
                "hoops",
                "swimming",
                "swim",
                "pool",
                "skating",
                "martial art",
                "karate",
                "taekwondo",
            }
        ),
    ),
    # --- MUSIC & PERFORMING ARTS ---
    ConceptNode(
        id="music",
        label="Music & Audio",
        terms=frozenset(
            {
                "music",
                "musical",
                "musician",
                "song",
                "songs",
                "melody",
                "rhythm",
                "concert",
                "jam",
                "jamming",
                "acoustic",
                "classical",
                "indie",
                "band",
                "orchestra",
                "sound",
            }
        ),
        related=(("arts", 0.45), ("casual_meetups", 0.3)),
    ),
    ConceptNode(
        id="singing",
        label="Singing & Vocals",
        parent="music",
        terms=frozenset(
            {
                "sing",
                "singing",
                "singer",
                "vocal",
                "vocals",
                "choir",
                "karaoke",
                "humming",
                "open mic",
            }
        ),
    ),
    ConceptNode(
        id="instruments",
        label="Guitar, Piano & Instruments",
        parent="music",
        terms=frozenset(
            {
                "guitar",
                "piano",
                "keyboard",
                "drums",
                "drum",
                "percussion",
                "violin",
                "flute",
                "sitar",
                "tabla",
                "ukulele",
                "bass",
                "instrumental",
                "instrument",
                "instruments",
            }
        ),
    ),
    ConceptNode(
        id="performing_arts",
        label="Dance, Theater & Performance",
        parent="music",
        terms=frozenset(
            {
                "dance",
                "dancing",
                "dancer",
                "theater",
                "theatre",
                "drama",
                "acting",
                "actor",
                "stage",
                "improv",
                "comedy",
                "standup",
            }
        ),
        related=(("arts", 0.5),),
    ),
    # --- TECHNOLOGY & INNOVATION ---
    ConceptNode(
        id="technology",
        label="Technology & Computing",
        terms=frozenset(
            {
                "tech",
                "technology",
                "computing",
                "computer",
                "computers",
                "software",
                "hardware",
                "digital",
                "innovation",
                "hackathon",
                "open source",
                "stem",
                "engineering",
                "engineer",
            }
        ),
        related=(("education", 0.35), ("career_coworking", 0.4)),
    ),
    ConceptNode(
        id="coding_web",
        label="Coding & Software Development",
        parent="technology",
        terms=frozenset(
            {
                "code",
                "coding",
                "coder",
                "program",
                "programming",
                "developer",
                "dev",
                "web development",
                "web",
                "frontend",
                "backend",
                "fullstack",
                "app",
                "mobile app",
                "python",
                "javascript",
                "typescript",
                "react",
                "java",
                "cloud",
                "cybersecurity",
            }
        ),
    ),
    ConceptNode(
        id="ai_robotics",
        label="AI, Data & Robotics",
        parent="technology",
        terms=frozenset(
            {
                "ai",
                "artificial intelligence",
                "machine learning",
                "ml",
                "data science",
                "analytics",
                "robot",
                "robotics",
                "electronics",
                "iot",
                "arduino",
                "raspberry",
                "automation",
            }
        ),
    ),
    # --- VISUAL ARTS, PHOTOGRAPHY & CRAFTS ---
    ConceptNode(
        id="arts",
        label="Arts & Creative Expression",
        terms=frozenset(
            {
                "art",
                "arts",
                "artist",
                "artistic",
                "creative",
                "creativity",
                "studio",
                "gallery",
                "museum",
                "design",
                "visual",
                "aesthetic",
            }
        ),
        related=(("music", 0.4), ("casual_meetups", 0.3)),
    ),
    ConceptNode(
        id="painting_sketching",
        label="Painting, Drawing & Illustration",
        parent="arts",
        terms=frozenset(
            {
                "paint",
                "painting",
                "painter",
                "sketch",
                "sketching",
                "draw",
                "drawing",
                "illustration",
                "watercolor",
                "acrylic",
                "oil painting",
                "canvas",
                "calligraphy",
                "doodle",
            }
        ),
    ),
    ConceptNode(
        id="photography_film",
        label="Photography & Filmmaking",
        parent="arts",
        terms=frozenset(
            {
                "photo",
                "photography",
                "photographer",
                "camera",
                "portrait",
                "street photography",
                "photowalk",
                "film",
                "filmmaking",
                "cinema",
                "video",
                "editing",
            }
        ),
    ),
    ConceptNode(
        id="crafts_diy",
        label="Crafts, Pottery & DIY",
        parent="arts",
        terms=frozenset(
            {
                "craft",
                "crafts",
                "diy",
                "pottery",
                "ceramics",
                "clay",
                "origami",
                "knitting",
                "crochet",
                "sewing",
                "handmade",
                "sculpt",
                "woodworking",
            }
        ),
    ),
    # --- FITNESS, MOVEMENT & WELLNESS ---
    ConceptNode(
        id="fitness",
        label="Fitness, Movement & Wellness",
        terms=frozenset(
            {
                "fit",
                "fitness",
                "exercise",
                "workout",
                "health",
                "healthy",
                "active",
                "movement",
                "wellness",
                "stamina",
                "wellbeing",
            }
        ),
        related=(("sports", 0.55),),
    ),
    ConceptNode(
        id="gym_yoga",
        label="Gym, Yoga & Mindfulness",
        parent="fitness",
        terms=frozenset(
            {
                "gym",
                "strength",
                "weights",
                "calisthenics",
                "yoga",
                "pranayama",
                "meditation",
                "mindful",
                "mindfulness",
                "pilates",
                "stretching",
                "aerobics",
                "zumba",
                "breathwork",
            }
        ),
        related=(("peer_support", 0.35),),
    ),
    ConceptNode(
        id="running_cycling_hiking",
        label="Running, Cycling, Walking & Hiking",
        parent="fitness",
        terms=frozenset(
            {
                "run",
                "running",
                "runner",
                "jog",
                "jogging",
                "marathon",
                "5k",
                "cycle",
                "cycling",
                "bike",
                "biking",
                "hike",
                "hiking",
                "trek",
                "trekking",
                "trail",
                "walk",
                "walking",
                "stroll",
                "park",
                "outdoor",
                "outdoors",
                "nature",
            }
        ),
        related=(("sports", 0.4),),
    ),
    # --- EDUCATION, BOOKS & LEARNING ---
    ConceptNode(
        id="education",
        label="Education & Learning",
        terms=frozenset(
            {
                "education",
                "educational",
                "learn",
                "learning",
                "knowledge",
                "academic",
                "school",
                "college",
                "university",
                "student",
                "students",
                "workshop",
                "skill",
                "skills",
            }
        ),
        related=(("volunteering", 0.3), ("technology", 0.25)),
    ),
    ConceptNode(
        id="study_tutoring",
        label="Study Groups, Tutoring & Mentorship",
        parent="education",
        terms=frozenset(
            {
                "study",
                "studying",
                "tutor",
                "tutoring",
                "mentor",
                "mentoring",
                "mentorship",
                "homework",
                "exam",
                "prep",
                "math",
                "science",
                "research",
                "peer",
                "buddy",
                "library",
            }
        ),
    ),
    ConceptNode(
        id="reading_writing",
        label="Reading, Book Clubs & Writing",
        parent="education",
        terms=frozenset(
            {
                "read",
                "reading",
                "book",
                "books",
                "book club",
                "literature",
                "novel",
                "poetry",
                "poem",
                "write",
                "writing",
                "storytelling",
                "journalism",
                "debate",
                "public speaking",
                "toastmasters",
            }
        ),
        related=(("casual_meetups", 0.4), ("arts", 0.35)),
    ),
    # --- LANGUAGES & NEWCOMER SUPPORT ---
    ConceptNode(
        id="languages_newcomer",
        label="Language Practice & Newcomer Welcome",
        terms=frozenset(
            {
                "language",
                "languages",
                "bilingual",
                "english",
                "hindi",
                "german",
                "french",
                "spanish",
                "japanese",
                "speak",
                "speaking",
                "conversation",
                "converse",
                "tandem",
                "fluent",
                "practice",
                "newcomer",
                "new in town",
                "arrived",
                "moved",
                "international",
                "abroad",
                "orientation",
                "anmeldung",
                "registration",
                "settled",
            }
        ),
        related=(("education", 0.45), ("casual_meetups", 0.45)),
    ),
    # --- VOLUNTEERING, NGO & SOCIAL IMPACT ---
    ConceptNode(
        id="volunteering",
        label="Volunteering & Social Impact",
        terms=frozenset(
            {
                "volunteer",
                "volunteering",
                "ngo",
                "charity",
                "nonprofit",
                "community service",
                "service",
                "social impact",
                "cause",
                "give back",
                "donate",
                "donation",
                "drive",
                "relief",
                "support",
            }
        ),
        related=(("casual_meetups", 0.25),),
    ),
    ConceptNode(
        id="ngo_mutual_aid",
        label="Community Care, Food & Education Drives",
        parent="volunteering",
        terms=frozenset(
            {
                "mutual aid",
                "food",
                "pantry",
                "ration",
                "clothing",
                "winter",
                "warmth",
                "shelter",
                "blood",
                "health camp",
                "underprivileged",
                "children",
                "youth",
                "literacy",
                "neighborhood",
                "neighbor",
                "aid",
                "care",
                "essentials",
            }
        ),
    ),
    ConceptNode(
        id="environment_climate",
        label="Environment, Sustainability & Animal Welfare",
        parent="volunteering",
        terms=frozenset(
            {
                "environment",
                "environmental",
                "climate",
                "sustainability",
                "sustainable",
                "cleanup",
                "clean up",
                "tree",
                "trees",
                "plantation",
                "forest",
                "recycl",
                "recycling",
                "zero waste",
                "river",
                "animal",
                "animals",
                "stray",
                "rescue",
                "wildlife",
            }
        ),
    ),
    ConceptNode(
        id="elder_accessibility",
        label="Senior Support & Digital Accessibility",
        parent="volunteering",
        terms=frozenset(
            {
                "accessible",
                "accessibility",
                "elder",
                "elderly",
                "senior",
                "seniors",
                "older",
                "grandfather",
                "grandmother",
                "grandparent",
                "grandparents",
                "smartphone",
                "portal",
                "telehealth",
                "screen reader",
                "lowvision",
                "neurodivergent",
                "sign language",
                "braille",
                "digital literacy",
                "inclusive",
            }
        ),
        related=(("technology", 0.35),),
    ),
    # --- SOCIAL CONNECTION, HOBBIES & PEER SUPPORT ---
    ConceptNode(
        id="social",
        label="Social Connection & Community Circles",
        terms=frozenset(
            {
                "social",
                "connection",
                "connect",
                "community",
                "friends",
                "friendship",
                "belonging",
                "companionship",
                "together",
                "circle",
                "gathering",
            }
        ),
    ),
    ConceptNode(
        id="casual_meetups",
        label="Meetups, Hobby Groups & Discussion Circles",
        parent="social",
        terms=frozenset(
            {
                "meetup",
                "meetups",
                "hangout",
                "coffee",
                "chai",
                "tea",
                "discussion",
                "talk",
                "hobby",
                "hobbies",
                "trivia",
                "weekend",
                "board game",
                "board games",
                "chess",
                "carrom",
                "tabletop",
                "quiz",
            }
        ),
    ),
    ConceptNode(
        id="peer_support",
        label="Peer Support & Emotional Wellbeing",
        parent="social",
        terms=frozenset(
            {
                "lonely",
                "loneliness",
                "isolated",
                "isolation",
                "listen",
                "listening",
                "mental health",
                "emotional",
                "empathy",
                "caregiver",
                "parenting",
                "grief",
                "calm",
                "safe space",
                "peer support",
            }
        ),
    ),
    ConceptNode(
        id="career_coworking",
        label="Coworking, Remote Work & Career",
        terms=frozenset(
            {
                "cowork",
                "coworking",
                "remote",
                "wfh",
                "freelance",
                "freelancer",
                "startup",
                "entrepreneur",
                "career",
                "resume",
                "interview",
                "focus",
                "quiet",
                "silent",
                "desk",
                "solo",
            }
        ),
        related=(("technology", 0.4),),
    ),
    ConceptNode(
        id="cooking_gardening",
        label="Cooking, Baking & Urban Gardening",
        terms=frozenset(
            {
                "cook",
                "cooking",
                "bake",
                "baking",
                "recipe",
                "recipes",
                "culinary",
                "kitchen",
                "vegan",
                "nutrition",
                "garden",
                "gardening",
                "plant",
                "plants",
                "compost",
                "terrace",
                "urban farming",
            }
        ),
        related=(("environment_climate", 0.35),),
    ),
)

_NODE_BY_ID: dict[str, ConceptNode] = {n.id: n for n in _CONCEPT_NODES}
_CHILDREN_BY_ID: dict[str, list[str]] = {n.id: [] for n in _CONCEPT_NODES}
for _node in _CONCEPT_NODES:
    if _node.parent and _node.parent in _CHILDREN_BY_ID:
        _CHILDREN_BY_ID[_node.parent].append(_node.id)

# Pre-compute stemmed cue sets per concept node for fast, deterministic matching
_NODE_STEMS: dict[str, set[str]] = {}
_NODE_PHRASES: dict[str, set[str]] = {}
for _node in _CONCEPT_NODES:
    s_set: set[str] = set()
    p_set: set[str] = set()
    for term in _node.terms:
        if " " in term:
            p_set.add(term)
        else:
            s_set.add(term)
            s_set.add(stem_token(term))
    _NODE_STEMS[_node.id] = {x for x in s_set if x}
    _NODE_PHRASES[_node.id] = p_set


@dataclass
class SemanticProfile:
    text: ExtractedText
    direct_hits: dict[str, list[str]]
    vector: dict[str, float]


def build_semantic_profile(features: ExtractedText) -> SemanticProfile:
    """Build a normalized sparse semantic concept vector with activation trace."""
    direct_hits: dict[str, list[str]] = {}
    raw_weights: dict[str, float] = {}

    combined_tokens = features.tokens | features.stems
    combined_phrases = features.phrases | features.bigrams

    for node in _CONCEPT_NODES:
        cues: list[str] = []
        stem_matches = sorted(combined_tokens & _NODE_STEMS[node.id])
        cues.extend(stem_matches)
        for phrase in _NODE_PHRASES[node.id]:
            if any(phrase in p for p in combined_phrases):
                cues.append(phrase)
        if cues:
            unique_cues = sorted(set(cues))
            direct_hits[node.id] = unique_cues
            # Base activation scales gently with number of distinct matched cues
            raw_weights[node.id] = min(1.4, 0.9 + 0.15 * len(unique_cues))

    # Propagate through Concept Graph:
    # 1) Child -> Parent (bottom-up: "cricket" strongly implies "sports")
    # 2) Parent -> Child (top-down: "sports" broadly activates "cricket", "football", ...)
    # 3) Related edges (e.g., "fitness" <-> "sports")
    vector: dict[str, float] = dict(raw_weights)
    for cid, weight in raw_weights.items():
        node = _NODE_BY_ID[cid]
        if node.parent:
            vector[node.parent] = max(vector.get(node.parent, 0.0), weight * 0.85)
        for child_id in _CHILDREN_BY_ID.get(cid, []):
            vector[child_id] = max(vector.get(child_id, 0.0), weight * 0.65)
        for rel_id, rel_weight in node.related:
            vector[rel_id] = max(vector.get(rel_id, 0.0), weight * rel_weight * 0.6)

    return SemanticProfile(text=features, direct_hits=direct_hits, vector=vector)


def _cosine_similarity(vec_a: dict[str, float], vec_b: dict[str, float]) -> float:
    if not vec_a or not vec_b:
        return 0.0
    shared = set(vec_a.keys()) & set(vec_b.keys())
    if not shared:
        return 0.0
    dot = sum(vec_a[k] * vec_b[k] for k in shared)
    norm_a = math.sqrt(sum(v * v for v in vec_a.values()))
    norm_b = math.sqrt(sum(v * v for v in vec_b.values()))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return min(1.0, dot / (norm_a * norm_b))


def _char_ngram_similarity(stems_a: set[str], stems_b: set[str]) -> float:
    """Fallback character 3-gram cosine similarity for unseen/future categories."""
    def _ngrams(stems: set[str]) -> dict[str, float]:
        counts: dict[str, float] = {}
        for s in stems:
            if len(s) < 4:
                continue
            padded = f"^{s}$"
            for i in range(len(padded) - 2):
                g = padded[i : i + 3]
                counts[g] = counts.get(g, 0.0) + 1.0
        return counts

    ng_a = _ngrams(stems_a)
    ng_b = _ngrams(stems_b)
    return _cosine_similarity(ng_a, ng_b)


def compute_semantic_alignment(
    user_sem: SemanticProfile,
    target_sem: SemanticProfile,
) -> tuple[float, list[str]]:
    """
    Compute generalized semantic similarity (0.0 - 1.0) and human-readable reasons.
    Combines concept-graph cosine similarity, stemmed token/bigram overlap,
    and character n-gram fallback for unseen categories.
    """
    reasons: list[str] = []

    concept_sim = _cosine_similarity(user_sem.vector, target_sem.vector)

    stem_overlap = sorted(user_sem.text.stems & target_sem.text.stems)
    bigram_overlap = sorted(user_sem.text.bigrams & target_sem.text.bigrams)

    # Stemmed token overlap score (captures morphology like coding <-> coder)
    stem_sim = 0.0
    if stem_overlap and user_sem.text.stems and target_sem.text.stems:
        denom = math.sqrt(len(user_sem.text.stems) * len(target_sem.text.stems))
        stem_sim = min(1.0, (len(stem_overlap) + 0.5 * len(bigram_overlap)) / max(1.0, denom))

    # Subword character n-gram & compound containment fallback (only used when concept & stem miss)
    ngram_sim = 0.0
    if concept_sim < 0.15 and stem_sim < 0.15:
        u_words = {w for w in (user_sem.text.tokens | user_sem.text.stems) if len(w) >= 4}
        t_words = {w for w in (target_sem.text.tokens | target_sem.text.stems) if len(w) >= 4}
        has_subword = any(
            (uw in tw or tw in uw)
            for uw in u_words
            for tw in t_words
        )
        if has_subword:
            ngram_sim = 0.55
        else:
            raw_ngram = _char_ngram_similarity(user_sem.text.stems, target_sem.text.stems)
            if raw_ngram >= 0.48:
                ngram_sim = raw_ngram * 0.65

    combined_sim = min(1.0, max(concept_sim, stem_sim * 0.9, ngram_sim))

    # Build clear human-readable explanation of *why* the concepts aligned
    shared_concepts = sorted(
        (set(user_sem.vector.keys()) & set(target_sem.vector.keys())),
        key=lambda cid: -(user_sem.vector[cid] * target_sem.vector[cid]),
    )
    if shared_concepts:
        top_cid = shared_concepts[0]
        top_label = _NODE_BY_ID[top_cid].label
        u_cues = user_sem.direct_hits.get(top_cid) or []
        t_cues = target_sem.direct_hits.get(top_cid) or []

        # Look for direct hits in child/parent concepts if top_cid was propagated
        if not u_cues:
            for cid, cues in user_sem.direct_hits.items():
                if _NODE_BY_ID[cid].parent == top_cid or top_cid in [
                    r[0] for r in _NODE_BY_ID[cid].related
                ]:
                    u_cues = cues
                    break
        if not t_cues:
            for cid, cues in target_sem.direct_hits.items():
                if _NODE_BY_ID[cid].parent == top_cid or top_cid in [
                    r[0] for r in _NODE_BY_ID[cid].related
                ]:
                    t_cues = cues
                    break

        if u_cues and t_cues and set(u_cues) != set(t_cues):
            reasons.append(
                f"Intent alignment in {top_label} ({u_cues[0]} \u2194 {t_cues[0]})"
            )
        elif u_cues or t_cues:
            sample = (u_cues or t_cues)[:2]
            reasons.append(f"Intent alignment in {top_label} ({', '.join(sample)})")
    elif ngram_sim > 0:
        reasons.append("Related topic similarity across your stated interests")

    return combined_sim, reasons


# --- LOCATION REGION CLUSTERS (separate dimension, never hides strong matches) ---
_CITY_REGIONS: tuple[tuple[str, frozenset[str]], ...] = (
    (
        "NCR",
        frozenset(
            {
                "delhi",
                "new delhi",
                "noida",
                "greater noida",
                "ghaziabad",
                "gurugram",
                "gurgaon",
                "faridabad",
            }
        ),
    ),
    (
        "Mumbai Metropolitan Region",
        frozenset({"mumbai", "navi mumbai", "thane", "kalyan", "vasai"}),
    ),
    ("Pune Metropolitan Region", frozenset({"pune", "pimpri", "pimpri-chinchwad"})),
    ("Bengaluru Region", frozenset({"bengaluru", "bangalore", "whitefield"})),
    ("Hyderabad Region", frozenset({"hyderabad", "secunderabad"})),
    ("Munich Region", frozenset({"munich", "munchen", "garching"})),
    ("Berlin Region", frozenset({"berlin", "potsdam"})),
)


def _find_region(city_norm: str) -> str | None:
    for region_name, members in _CITY_REGIONS:
        if city_norm in members:
            return region_name
    return None


def score_location(
    user_city: str | None,
    target_city: str | None,
) -> tuple[int, str | None]:
    """
    Score location as a separate dimension (0-25).
    Never eliminates a strong interest match; always provides a clear location label.
    """
    if not target_city or not target_city.strip():
        return 5, "Flexible or online-friendly location"

    clean_target = " ".join(target_city.strip().split())
    norm_target = clean_target.lower()

    if not user_city:
        return 0, f"Located in {clean_target}"

    if norm_target == user_city:
        return 25, f"Located in your preferred city ({clean_target})"

    user_region = _find_region(user_city)
    target_region = _find_region(norm_target)
    if user_region and user_region == target_region:
        return 12, f"Nearby city in {user_region} ({clean_target})"

    return 0, f"Other city ({clean_target}) — matched on strong interest alignment"


def score_event_location(
    user_city: str | None,
    user_city_display: str | None,
    event_location: str | None,
) -> tuple[int, str | None]:
    """Score event location separately without hiding strong interest matches."""
    if not event_location or not event_location.strip():
        return 0, None

    loc_lower = event_location.strip().lower()
    if not user_city:
        return 0, f"Location: {event_location.strip()}"

    if user_city in loc_lower:
        return 25, f"Happening in {user_city_display or user_city.title()}"

    user_region = _find_region(user_city)
    if user_region:
        for region_name, members in _CITY_REGIONS:
            if region_name == user_region and any(m in loc_lower for m in members):
                return 12, f"Nearby in {user_region} ({event_location.strip()})"

    return 0, f"Other city ({event_location.strip()}) — strong interest alignment"
