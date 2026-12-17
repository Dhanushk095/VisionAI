const HISTORY_KEY = "visionai_detection_history";
const SETTINGS_KEY = "visionai_settings";

export const DEFAULT_SETTINGS = {
  confidenceThreshold: 0.25,
  maxDetections: 20,
  boxColor: "#10b981",
  personBoxColor: "#6577ff",
  autoSaveHistory: true,
};

export function getSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(newSettings) {
  try {
    const merged = { ...getSettings(), ...newSettings };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
    window.dispatchEvent(new Event("visionai-settings-updated"));
    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS, ...newSettings };
  }
}

export function getHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addHistoryEntry(entry) {
  const settings = getSettings();
  if (!settings.autoSaveHistory) return;

  try {
    const history = getHistory();
    const record = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label: entry.label || "Unknown",
      confidence: Number(entry.confidence) || 0,
      source: entry.source || "Image Recognition",
      model: entry.model || "MobileNet V2",
      inferenceMs: Number(entry.inferenceMs) || 85,
      timestamp: new Date().toISOString(),
    };

    const updated = [record, ...history].slice(0, 100);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("visionai-history-updated"));
  } catch (err) {
    console.error("Failed to save history entry:", err);
  }
}

export function clearHistory() {
  try {
    localStorage.removeItem(HISTORY_KEY);
    window.dispatchEvent(new Event("visionai-history-updated"));
  } catch (err) {
    console.error("Failed to clear history:", err);
  }
}

export function resetAllVisionData() {
  try {
    localStorage.removeItem(HISTORY_KEY);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
    window.dispatchEvent(new Event("visionai-history-updated"));
    window.dispatchEvent(new Event("visionai-settings-updated"));
  } catch (err) {
    console.error("Failed to reset settings:", err);
  }
}
