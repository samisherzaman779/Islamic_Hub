/**
 * Namaz step TTS — must be invoked synchronously from a user gesture (click/tap)
 * so Web Speech API is not blocked (Chrome/Edge).
 */

export type NamazTtsLang = "en" | "ur";

function pickArabicVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const arPatterns = ["ar-SA", "ar-EG", "ar-AE", "ar-XA", "ar"];
  for (const p of arPatterns) {
    const v = voices.find((x) => x.lang === p || x.lang.startsWith(p + "-"));
    if (v) return v;
  }
  const arByLang = voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
  if (arByLang) return arByLang;
  const arByName = voices.find((v) => /arabic|عربي/i.test(v.name));
  if (arByName) return arByName;
  return voices[0] ?? null;
}

/**
 * Queue Arabic then translation on speechSynthesis.
 * Call only from a click/keydown handler (same synchronous turn as the gesture).
 */
export function playNamazSpeechInUserGesture(options: {
  arabic: string;
  translation: string;
  lang: NamazTtsLang;
  /** Namaz visual guide: only Arabic TTS (no Urdu/English). */
  arabicOnly?: boolean;
  onComplete?: () => void;
  onError?: (msg: string) => void;
}): void {
  const { arabic, translation, lang, arabicOnly, onComplete, onError } = options;
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onError?.("Speech synthesis is not available.");
    onComplete?.();
    return;
  }

  const synth = window.speechSynthesis;
  synth.resume?.();
  synth.cancel();
  synth.getVoices();

  const arabicText = arabic.trim();
  const translationText = translation.trim();

  const done = () => {
    onComplete?.();
  };

  const handleError = (msg: string) => {
    onError?.(msg);
    done();
  };

  if (arabicOnly) {
    if (!arabicText) {
      done();
      return;
    }
    const arVoice = pickArabicVoice(synth.getVoices());
    const arUtterance = new SpeechSynthesisUtterance(arabicText);
    arUtterance.lang = "ar";
    arUtterance.rate = 0.85;
    if (arVoice) arUtterance.voice = arVoice;
    let fired = false;
    const onceComplete = () => {
      if (fired) return;
      fired = true;
      onComplete?.();
    };
    arUtterance.onend = onceComplete;
    arUtterance.onerror = () => {
      if (fired) return;
      fired = true;
      onError?.("Failed to play Arabic.");
      onComplete?.();
    };
    synth.speak(arUtterance);
    return;
  }

  if (arabicText && translationText) {
    const arVoice = pickArabicVoice(synth.getVoices());
    const arUtterance = new SpeechSynthesisUtterance(arabicText);
    arUtterance.lang = "ar";
    arUtterance.rate = 0.85;
    if (arVoice) arUtterance.voice = arVoice;
    arUtterance.onend = () => {
      const trUtterance = new SpeechSynthesisUtterance(translationText);
      trUtterance.lang = lang === "ur" ? "ur-PK" : "en";
      trUtterance.rate = 0.9;
      trUtterance.onend = done;
      trUtterance.onerror = () => handleError("Failed to play translation.");
      synth.speak(trUtterance);
    };
    arUtterance.onerror = () => handleError("Failed to play Arabic.");
    synth.speak(arUtterance);
    return;
  }

  if (arabicText) {
    const arVoice = pickArabicVoice(synth.getVoices());
    const arUtterance = new SpeechSynthesisUtterance(arabicText);
    arUtterance.lang = "ar";
    arUtterance.rate = 0.85;
    if (arVoice) arUtterance.voice = arVoice;
    arUtterance.onend = done;
    arUtterance.onerror = () => handleError("Failed to play Arabic.");
    synth.speak(arUtterance);
    return;
  }

  if (translationText) {
    const trUtterance = new SpeechSynthesisUtterance(translationText);
    trUtterance.lang = lang === "ur" ? "ur-PK" : "en";
    trUtterance.rate = 0.9;
    trUtterance.onend = done;
    trUtterance.onerror = () => handleError("Failed to play translation.");
    synth.speak(trUtterance);
    return;
  }

  done();
}

/**
 * Arabic-only TTS for Auto mode after step 0 (chained from prior utterance / not the initial user gesture).
 * Returns a cancel function; call on unmount or step change.
 */
export function playNamazArabicAuto(options: {
  text: string;
  onComplete?: () => void;
}): () => void {
  const { text, onComplete } = options;
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onComplete?.();
    return () => {};
  }

  const synth = window.speechSynthesis;
  synth.resume?.();
  synth.cancel();
  synth.getVoices();

  const trimmed = text.trim();
  if (!trimmed) {
    /** Defer so caller is not synchronous-flushed through many steps in one tick */
    const t = window.setTimeout(() => onComplete?.(), 80);
    return () => window.clearTimeout(t);
  }

  const arVoice = pickArabicVoice(synth.getVoices());
  const u = new SpeechSynthesisUtterance(trimmed);
  u.lang = "ar";
  u.rate = 0.85;
  if (arVoice) u.voice = arVoice;
  /** Browsers may fire both onend and onerror — never advance twice. */
  let finished = false;
  const once = () => {
    if (finished) return;
    finished = true;
    onComplete?.();
  };
  u.onend = once;
  u.onerror = once;
  synth.speak(u);

  return () => {
    synth.cancel();
  };
}
