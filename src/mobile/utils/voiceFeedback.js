const VOICEBACK_STORAGE_KEY = "successor_voiceback_enabled";

export function isVoicebackEnabled() {
  try {
    const val = localStorage.getItem(VOICEBACK_STORAGE_KEY);
    return val === null ? true : val === "true";
  } catch (_) {
    return true;
  }
}

export function setVoicebackEnabled(enabled) {
  try {
    localStorage.setItem(VOICEBACK_STORAGE_KEY, String(Boolean(enabled)));
  } catch (_) {}
}

export function isSpeechSynthesisSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/**
 * Speak a real TTS voiceback message using Web SpeechSynthesis API.
 */
export function speakVoiceback(text, { rate = 1.02, pitch = 1.0, force = false } = {}) {
  if (!text) return false;
  if (!force && !isVoicebackEnabled()) return false;
  if (!isSpeechSynthesisSupported()) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = rate;
    utterance.pitch = pitch;

    const voices = window.speechSynthesis.getVoices?.() || [];
    const preferred =
      voices.find((v) => v.lang?.startsWith("en") && v.localService) ||
      voices.find((v) => v.lang?.startsWith("en"));
    if (preferred) utterance.voice = preferred;

    window.speechSynthesis.speak(utterance);
    return true;
  } catch (err) {
    console.warn("Voiceback speech synthesis failed:", err);
    return false;
  }
}

/**
 * Speak personalized task-saved confirmation:
 * e.g. "Ok Raam, task saved"
 */
export function speakTaskSaved(displayName) {
  const firstName =
    String(displayName || "")
      .trim()
      .split(/\s+/)[0] || "there";
  return speakVoiceback(`Ok ${firstName}, task saved`);
}
