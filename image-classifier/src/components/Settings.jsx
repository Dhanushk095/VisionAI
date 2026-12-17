import React, { useState } from "react";
import {
  DEFAULT_SETTINGS,
  getSettings,
  resetAllVisionData,
  saveSettings,
} from "../utils/visionStorage";

const BOX_COLOR_PRESETS = [
  { name: "Emerald", value: "#10b981" },
  { name: "Indigo", value: "#6577ff" },
  { name: "Cyan", value: "#06b6d4" },
  { name: "Amber", value: "#f59e0b" },
];

export default function Settings() {
  const [settings, setSettings] = useState(() => getSettings());
  const [savedToast, setSavedToast] = useState(false);
  const [isLight, setIsLight] = useState(() =>
    document.body.classList.contains("light-theme")
  );

  const updateField = (key, value) => {
    const updated = saveSettings({ [key]: value });
    setSettings(updated);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const handleThemeSwitch = () => {
    document.body.classList.toggle("light-theme");
    setIsLight(document.body.classList.contains("light-theme"));
  };

  const handleReset = () => {
    resetAllVisionData();
    setSettings({ ...DEFAULT_SETTINGS });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <main>
      <section className="workspace-grid">
        {/* Left Column: Model & Detection Controls */}
        <div className="workspace-card">
          <div className="section-header">
            <div>
              <h2>Live Detection Parameters (YOLOv8n)</h2>
              <p>Adjust sensitivity and box limits applied to Live Camera</p>
            </div>
            {savedToast && <span className="status-badge">Saved</span>}
          </div>

          <div className="prediction-list">
            {/* Confidence Slider */}
            <div className="selected-file" style={{ marginTop: 0, display: "block" }}>
              <div className="prediction-top">
                <span>Minimum Confidence Threshold</span>
                <strong>{Math.round(settings.confidenceThreshold * 100)}%</strong>
              </div>
              <input
                type="range"
                min="0.15"
                max="0.75"
                step="0.05"
                value={settings.confidenceThreshold}
                onChange={(e) =>
                  updateField("confidenceThreshold", parseFloat(e.target.value))
                }
                style={{ width: "100%", cursor: "pointer" }}
              />
              <small>
                Lower values (20%–25%) detect more objects; higher values (45%+) show only high-certainty matches.
              </small>
            </div>

            {/* Max Simultaneous Boxes */}
            <div className="selected-file" style={{ marginTop: 0 }}>
              <div>
                <strong>Maximum Simultaneous Detections</strong>
                <small>Cap the number of bounding boxes drawn per frame</small>
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                {[5, 10, 20].map((limit) => (
                  <button
                    key={limit}
                    type="button"
                    onClick={() => updateField("maxDetections", limit)}
                    style={{
                      padding: "7px 12px",
                      borderRadius: "7px",
                      border: "1px solid rgba(110, 125, 255, 0.3)",
                      background:
                        settings.maxDetections === limit
                          ? "#4f7ff5"
                          : "transparent",
                      color: settings.maxDetections === limit ? "#fff" : "inherit",
                      fontWeight: 600,
                      fontSize: "12px",
                      cursor: "pointer",
                    }}
                  >
                    {limit}
                  </button>
                ))}
              </div>
            </div>

            {/* Bounding Box Color */}
            <div className="selected-file" style={{ marginTop: 0 }}>
              <div>
                <strong>Object Bounding Box Color</strong>
                <small>Accent highlight for detected books, phones, and items</small>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                {BOX_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    title={preset.name}
                    onClick={() => updateField("boxColor", preset.value)}
                    style={{
                      width: "26px",
                      height: "26px",
                      borderRadius: "50%",
                      background: preset.value,
                      border:
                        settings.boxColor === preset.value
                          ? "3px solid #ffffff"
                          : "1px solid rgba(255,255,255,0.2)",
                      cursor: "pointer",
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Interface & Data */}
        <div className="insights-column">
          <div className="workspace-card">
            <div className="section-header">
              <div>
                <h2>Appearance & Logging</h2>
                <p>Workspace theme and automatic history recording</p>
              </div>
            </div>

            <div className="prediction-list">
              <div className="selected-file" style={{ marginTop: 0 }}>
                <div>
                  <strong>Interface Theme</strong>
                  <small>
                    Active: {isLight ? "Warm Light Mode" : "Dark Space Mode"}
                  </small>
                </div>
                <button
                  type="button"
                  className="upload-button"
                  style={{ border: "none" }}
                  onClick={handleThemeSwitch}
                >
                  Switch Theme
                </button>
              </div>

              <div className="selected-file" style={{ marginTop: 0 }}>
                <div>
                  <strong>Auto-Save Predictions</strong>
                  <small>Record static image results into Detection History</small>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateField("autoSaveHistory", !settings.autoSaveHistory)
                  }
                  style={{
                    padding: "8px 14px",
                    borderRadius: "7px",
                    border: "none",
                    background: settings.autoSaveHistory ? "#10b981" : "#3b4050",
                    color: "#fff",
                    fontWeight: 600,
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  {settings.autoSaveHistory ? "Enabled" : "Paused"}
                </button>
              </div>

              <div className="selected-file" style={{ marginTop: 0 }}>
                <div>
                  <strong>Reset Local Storage</strong>
                  <small>Clear history log and restore default thresholds</small>
                </div>
                <button
                  type="button"
                  className="clear-button"
                  onClick={handleReset}
                  style={{
                    padding: "8px 13px",
                    border: "1px solid rgba(255, 100, 100, 0.35)",
                    borderRadius: "7px",
                    color: "#ff7b7b",
                    fontSize: "12px",
                  }}
                >
                  Restore Defaults
                </button>
              </div>
            </div>
          </div>

          <div className="workspace-card">
            <div className="section-header">
              <div>
                <h2>System Environment</h2>
                <p>Local browser runtime specifications</p>
              </div>
            </div>
            <div className="image-data">
              <div>
                <span>Privacy Mode</span>
                <strong>100% On-Device (No Cloud)</strong>
              </div>
              <div>
                <span>Image Engine</span>
                <strong>TensorFlow.js + MobileNet V2</strong>
              </div>
              <div>
                <span>Camera Engine</span>
                <strong>ONNX Runtime Web + YOLOv8n</strong>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
