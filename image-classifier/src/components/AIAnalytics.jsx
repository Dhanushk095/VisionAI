import React, { useEffect, useMemo, useState } from "react";
import { getHistory } from "../utils/visionStorage";

export default function AIAnalytics() {
  const [history, setHistory] = useState(() => getHistory());

  useEffect(() => {
    const sync = () => setHistory(getHistory());
    window.addEventListener("visionai-history-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("visionai-history-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const metrics = useMemo(() => {
    if (history.length === 0) {
      return {
        total: 0,
        avgConfidence: 0,
        avgLatency: 0,
        topClass: "--",
        classBreakdown: [],
        mobilenetCount: 0,
        yoloCount: 0,
      };
    }

    let confSum = 0;
    let latencySum = 0;
    let mobilenetCount = 0;
    let yoloCount = 0;
    const classCounts = {};

    history.forEach((item) => {
      confSum += item.confidence;
      latencySum += item.inferenceMs || 85;
      if (item.model.toLowerCase().includes("yolo")) {
        yoloCount += 1;
      } else {
        mobilenetCount += 1;
      }
      classCounts[item.label] = (classCounts[item.label] || 0) + 1;
    });

    const sortedClasses = Object.entries(classCounts)
      .map(([label, count]) => ({
        label,
        count,
        share: Math.round((count / history.length) * 100),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return {
      total: history.length,
      avgConfidence: Math.round((confSum / history.length) * 100),
      avgLatency: Math.round(latencySum / history.length),
      topClass: sortedClasses[0]?.label || "--",
      classBreakdown: sortedClasses,
      mobilenetCount,
      yoloCount,
    };
  }, [history]);

  return (
    <main>
      {/* 4 KPI Cards */}
      <section className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">TOTAL INFERENCES</span>
          <strong>{metrics.total}</strong>
          <small>Images & live snapshots logged</small>
        </div>

        <div className="stat-card">
          <span className="stat-label">MEAN CONFIDENCE</span>
          <strong>{metrics.avgConfidence}%</strong>
          <small>Across recorded predictions</small>
        </div>

        <div className="stat-card">
          <span className="stat-label">TOP DETECTED CLASS</span>
          <strong>{metrics.topClass}</strong>
          <small>Most frequent label</small>
        </div>

        <div className="stat-card">
          <span className="stat-label">AVG INFERENCE TIME</span>
          <strong>{metrics.avgLatency} ms</strong>
          <small>Zero-server local execution</small>
        </div>
      </section>

      {/* Two-Column Analytics Breakdown */}
      <section className="workspace-grid">
        <div className="workspace-card">
          <div className="section-header">
            <div>
              <h2>Top Predicted Classes</h2>
              <p>Frequency share across your recorded session history</p>
            </div>
          </div>

          {metrics.classBreakdown.length === 0 ? (
            <div className="empty-state" style={{ minHeight: "190px" }}>
              <span>DATA</span>
              <p style={{ maxWidth: "280px" }}>
                Run classifications or capture live camera detections to visualize class distribution.
              </p>
            </div>
          ) : (
            <div className="prediction-list">
              {metrics.classBreakdown.map((item) => (
                <div className="prediction-item" key={item.label}>
                  <div className="prediction-top">
                    <span>
                      {item.label} ({item.count}x)
                    </span>
                    <strong>{item.share}%</strong>
                  </div>
                  <div className="confidence-bar">
                    <div
                      className="confidence-fill"
                      style={{ width: `${item.share}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="insights-column">
          <div className="workspace-card">
            <div className="section-header">
              <div>
                <h2>Model Utilization</h2>
                <p>Dual-engine workload split</p>
              </div>
            </div>

            <div className="model-details">
              <div>
                <span>MobileNet V2 (1K)</span>
                <strong>{metrics.mobilenetCount} runs</strong>
              </div>
              <div>
                <span>YOLOv8n (80 COCO)</span>
                <strong>{metrics.yoloCount} runs</strong>
              </div>
              <div>
                <span>TF.js Backend</span>
                <strong>WebGL / CPU</strong>
              </div>
              <div>
                <span>ONNX Backend</span>
                <strong>WASM SIMD</strong>
              </div>
            </div>
          </div>

          <div className="workspace-card">
            <div className="section-header">
              <div>
                <h2>Architecture Roadmap</h2>
                <p>Current Mini-Project vs. Main Project</p>
              </div>
            </div>

            <div className="image-data">
              <div>
                <span>Phase 1 (Active)</span>
                <strong>Static Image Classification</strong>
              </div>
              <div>
                <span>Phase 2 (Active)</span>
                <strong>Multi-Object Live Camera</strong>
              </div>
              <div>
                <span>Phase 3 (Main Project)</span>
                <strong>Sign Language & Gesture AI</strong>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
