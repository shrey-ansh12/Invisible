import { AppLocale } from "./types";

const SKIP_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "SVG",
  "CODE",
  "PRE",
  "TEXTAREA",
  "INPUT",
]);

const DELIMITER = "\n@@INV@@\n";
const STORAGE_PREFIX = "invisible_tr_";

const originalTexts = new WeakMap<Text, string>();
const lastTranslatedTexts = new WeakMap<Text, string>();
const originalAttrs = new WeakMap<
  Element,
  { placeholder?: string; ariaLabel?: string; title?: string }
>();
const lastTranslatedAttrs = new WeakMap<
  Element,
  { placeholder?: string; ariaLabel?: string; title?: string }
>();

const memoryCache = new Map<string, Map<string, string>>();

function getLocaleCache(locale: AppLocale): Map<string, string> {
  let cache = memoryCache.get(locale);
  if (cache) return cache;
  cache = new Map<string, string>();
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${locale}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        for (const [k, v] of Object.entries(parsed)) {
          cache.set(k, v);
        }
      }
    } catch {
      // ignore storage errors
    }
  }
  memoryCache.set(locale, cache);
  return cache;
}

function persistLocaleCache(locale: AppLocale, cache: Map<string, string>) {
  if (typeof window === "undefined") return;
  try {
    // Keep cache bounded to 1500 entries per locale
    const entries = Array.from(cache.entries()).slice(-1500);
    window.localStorage.setItem(
      `${STORAGE_PREFIX}${locale}`,
      JSON.stringify(Object.fromEntries(entries))
    );
  } catch {
    // ignore storage quota errors
  }
}

function shouldTranslateText(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length < 2) return false;
  // Skip pure numbers, dates, timestamps, handles, URLs, symbols
  if (/^[\d\s.,:%+\-–—/·•|()]+$/.test(trimmed)) return false;
  if (/^[@#]\S+$/.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return false;
  return /[a-zA-Z\u00C0-\u024F]/.test(trimmed);
}

function isSkippedElement(el: Element | null): boolean {
  let cur: Element | null = el;
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName)) return true;
    if (cur.getAttribute("data-no-translate") === "true") return true;
    if (cur.getAttribute("data-typing") === "true") return true;
    cur = cur.parentElement;
  }
  return false;
}

async function fetchGoogleTranslation(
  text: string,
  targetLocale: AppLocale,
  signal?: AbortSignal
): Promise<string> {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
    targetLocale
  )}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    return text;
  }
  return (data[0] as Array<[string, ...unknown[]]>)
    .map((seg) => (typeof seg?.[0] === "string" ? seg[0] : ""))
    .join("");
}

async function translateBatch(
  texts: string[],
  targetLocale: AppLocale,
  cache: Map<string, string>,
  signal?: AbortSignal
): Promise<void> {
  const uniqueMissing = Array.from(
    new Set(texts.filter((t) => !cache.has(t)))
  );
  if (uniqueMissing.length === 0) return;

  // Group into chunks under ~1600 encoded chars
  const chunks: string[][] = [];
  let current: string[] = [];
  let currentLen = 0;

  for (const item of uniqueMissing) {
    if (current.length > 0 && currentLen + item.length > 1200) {
      chunks.push(current);
      current = [];
      currentLen = 0;
    }
    current.push(item);
    currentLen += item.length + DELIMITER.length;
  }
  if (current.length > 0) chunks.push(current);

  await Promise.all(
    chunks.map(async (chunk) => {
      if (signal?.aborted) return;
      try {
        const joined = chunk.join(DELIMITER);
        const translated = await fetchGoogleTranslation(
          joined,
          targetLocale,
          signal
        );
        const parts = translated.split(/\s*@@INV@@\s*/);
        if (parts.length === chunk.length) {
          for (let i = 0; i < chunk.length; i++) {
            const val = parts[i].trim() || chunk[i];
            cache.set(chunk[i], val);
          }
          return;
        }
      } catch {
        // fall through to per-item fallback if batch failed
      }

      // Fallback: translate individual items in small parallel batches
      for (let i = 0; i < chunk.length; i += 5) {
        if (signal?.aborted) return;
        const slice = chunk.slice(i, i + 5);
        await Promise.all(
          slice.map(async (item) => {
            try {
              const t = await fetchGoogleTranslation(item, targetLocale, signal);
              cache.set(item, t.trim() || item);
            } catch {
              // keep original on network failure
            }
          })
        );
      }
    })
  );

  persistLocaleCache(localeFromSignalFree(targetLocale), cache);
}

function localeFromSignalFree(locale: AppLocale): AppLocale {
  return locale;
}

/**
 * Restores all previously translated DOM text nodes and form attributes
 * back to their original English values.
 */
export function restoreOriginalPageText(root: ParentNode = document.body): void {
  if (typeof document === "undefined" || !root) return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode() as Text | null;
  while (node) {
    const orig = originalTexts.get(node);
    if (orig !== undefined && node.nodeValue !== orig) {
      node.nodeValue = orig;
    }
    lastTranslatedTexts.delete(node);
    node = walker.nextNode() as Text | null;
  }

  const elements = (root as Element).querySelectorAll?.(
    "[placeholder], [aria-label], [title]"
  );
  if (elements) {
    elements.forEach((el) => {
      const orig = originalAttrs.get(el);
      if (!orig) return;
      if (orig.placeholder !== undefined) {
        el.setAttribute("placeholder", orig.placeholder);
      }
      if (orig.ariaLabel !== undefined) {
        el.setAttribute("aria-label", orig.ariaLabel);
      }
      if (orig.title !== undefined) {
        el.setAttribute("title", orig.title);
      }
      lastTranslatedAttrs.delete(el);
    });
  }
}

/**
 * Translates all visible English text nodes and form placeholders/labels
 * in-place without altering React's DOM tree structure.
 */
export async function translatePageInPlace(
  targetLocale: AppLocale,
  signal?: AbortSignal
): Promise<void> {
  if (typeof document === "undefined" || !document.body) return;
  if (targetLocale === "en") {
    restoreOriginalPageText(document.body);
    return;
  }

  const cache = getLocaleCache(targetLocale);

  // 1. Collect text nodes
  const textEntries: Array<{
    node: Text;
    leading: string;
    trimmed: string;
    trailing: string;
  }> = [];

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode() as Text | null;
  while (node) {
    if (!isSkippedElement(node.parentElement)) {
      const currentVal = node.nodeValue ?? "";
      const lastTranslated = lastTranslatedTexts.get(node);
      // If React replaced the text node value since we last translated it,
      // treat the new value as the fresh original source text.
      if (lastTranslated === undefined || currentVal !== lastTranslated) {
        originalTexts.set(node, currentVal);
      }
      const sourceText = originalTexts.get(node) ?? currentVal;
      if (shouldTranslateText(sourceText)) {
        const match = sourceText.match(/^(\s*)([\s\S]*?)(\s*)$/);
        if (match) {
          textEntries.push({
            node,
            leading: match[1],
            trimmed: match[2],
            trailing: match[3],
          });
        }
      }
    }
    node = walker.nextNode() as Text | null;
  }

  // 2. Collect placeholders / aria-labels / titles
  const attrEntries: Array<{
    el: Element;
    attr: "placeholder" | "aria-label" | "title";
    source: string;
  }> = [];

  const elements = document.body.querySelectorAll(
    "[placeholder], [aria-label], [title]"
  );
  elements.forEach((el) => {
    if (el.getAttribute("data-no-translate") === "true") return;
    if (isSkippedElement(el.parentElement)) return;

    const orig = originalAttrs.get(el) ?? {};
    const last = lastTranslatedAttrs.get(el) ?? {};

    const checkAttr = (
      attr: "placeholder" | "aria-label" | "title",
      key: "placeholder" | "ariaLabel" | "title"
    ) => {
      const cur = el.getAttribute(attr);
      if (!cur) return;
      if (last[key] === undefined || cur !== last[key]) {
        orig[key] = cur;
      }
      const src = orig[key] ?? cur;
      if (shouldTranslateText(src)) {
        attrEntries.push({ el, attr, source: src.trim() });
      }
    };

    checkAttr("placeholder", "placeholder");
    checkAttr("aria-label", "ariaLabel");
    checkAttr("title", "title");
    originalAttrs.set(el, orig);
  });

  // 3. Translate all missing strings in batches
  const allStrings = [
    ...textEntries.map((e) => e.trimmed),
    ...attrEntries.map((e) => e.source),
  ];

  await translateBatch(allStrings, targetLocale, cache, signal);
  if (signal?.aborted) return;

  // 4. Apply translations in-place
  for (const entry of textEntries) {
    const translated = cache.get(entry.trimmed);
    if (!translated) continue;
    const nextVal = `${entry.leading}${translated}${entry.trailing}`;
    if (entry.node.nodeValue !== nextVal) {
      entry.node.nodeValue = nextVal;
    }
    lastTranslatedTexts.set(entry.node, nextVal);
  }

  for (const entry of attrEntries) {
    const translated = cache.get(entry.source);
    if (!translated) continue;
    if (entry.el.getAttribute(entry.attr) !== translated) {
      entry.el.setAttribute(entry.attr, translated);
    }
    const prevLast = lastTranslatedAttrs.get(entry.el) ?? {};
    if (entry.attr === "placeholder") prevLast.placeholder = translated;
    if (entry.attr === "aria-label") prevLast.ariaLabel = translated;
    if (entry.attr === "title") prevLast.title = translated;
    lastTranslatedAttrs.set(entry.el, prevLast);
  }
}
