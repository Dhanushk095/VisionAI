import React, { useEffect, useMemo, useState } from "react";
import { clearHistory, getHistory } from "../utils/visionStorage";

export default function DetectionHistory() {
  const [history, setHistory] = useState(() => getHistory());
  const [filterSource, setFilterSource] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const sync = () => setHistory(getHistory());
    window.addEventListener("visionai-history-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("visionai-history-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const matchesSource =
        filterSource === "ALL" || item.source === filterSource;
      const matchesSearch = item.label
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase());
      return matchesSource && matchesSearch;
    });
  }, [history, filterSource, searchQuery]);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(filteredHistory, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `visionai-history-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    clearHistory();
    setHistory([]);
  };

  return (
    <main>
      {/* Filter, Search & Export Toolbar */}
      <div
        className="workspace-card"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "18px",
        }}
      >
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {["ALL", "Image Recognition", "Live Camera"].map((source) => (
            <button
              key={source}
              type="button"
              onClick={() => setFilterSource(source)}
              style={{
                padding: "8px 13px",
                borderRadius: "7px",
                border: "1px solid rgba(110, 125, 255, 0.25)",
                background:
                  filterSource === source
                    ? "linear-gradient(135deg, #4f7ff5, #6959ed)"
                    : "transparent",
                color: filterSource === source ? "#ffffff" : "inherit",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {source === "ALL" ? `All (${history.length})` : source}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="Search predicted class..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              minWidth: "220px",
              padding: "8px 12px",
              borderRadius: "8px",
              border: "1px solid rgba(120, 130, 160, 0.28)",
              background: "rgba(255, 255, 255, 0.04)",
              color: "inherit",
              fontSize: "12px",
              outline: "none",
            }}
          />

          <button
            type="button"
            className="upload-button"
            onClick={handleExportJson}
            disabled={filteredHistory.length === 0}
            style={{
              border: "none",
              opacity: filteredHistory.length === 0 ? 0.5 : 1,
            }}
          >
            Export JSON
          </button>

          <button
            type="button"
            className="clear-button"
            onClick={handleClear}
            style={{
              padding: "9px 14px",
              border: "1px solid rgba(255, 100, 100, 0.3)",
              borderRadius: "7px",
              color: "#ff7b7b",
              fontSize: "12px",
            }}
          >
            Clear Log
          </button>
        </div>
      </div>

      {/* Recorded History List */}
      <div className="workspace-card">
        <div className="section-header">
          <div>
            <h2>Detection History</h2>
            <p>Showing {filteredHistory.length} saved inference records</p>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="empty-state" style={{ minHeight: "220px" }}>
            <span>LOG</span>
            <p style={{ maxWidth: "320px" }}>
              No detection records found yet. Analyze an image in Image Recognition or click Save Snapshot in Live Camera to populate your history.
            </p>
          </div>
        ) : (
          <div className="prediction-list">
            {filteredHistory.map((item) => {
              const pct = Math.round(item.confidence * 100);
              return (
                <div
                  key={item.id}
                  className="selected-file"
                  style={{ marginTop: 0, flexWrap: "wrap" }}
                >
                  <div style={{ minWidth: "180px" }}>
                    <strong>{item.label}</strong>
                    <small>
                      {item.source} • {item.model} • {item.inferenceMs} ms
                    </small>
                  </div>

                  <div style={{ flex: 1, minWidth: "180px", maxWidth: "340px" }}>
                    <div className="prediction-top">
                      <span>Confidence</span>
                      <strong>{pct}%</strong>
                    </div>
                    <div className="confidence-bar">
                      <div
                        className="confidence-fill"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <small>
                      {new Date(item.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </small>
                    <small>{new Date(item.timestamp).toLocaleDateString()}</small>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
