import React, { useState } from "react";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Dashboard from "./components/Dashboard";
import ImageClassifier from "./ImageClassifier";
import LiveCamera from "./components/LiveCamera";
import DetectionHistory from "./components/DetectionHistory";
import AIAnalytics from "./components/AIAnalytics";
import Settings from "./components/Settings";
import CustomModel from "./components/CustomModel";


function App() {
  const [currentPage, setCurrentPage] = useState("Dashboard");

  const handleNavigate = (page) => {
    setCurrentPage(page);
  };

  const handleNewAnalysis = () => {
    setCurrentPage("Image Recognition");
  };

  return (
    <div className="dashboard">
      {/* =====================================================
          SIDEBAR
          ===================================================== */}
      <Sidebar
        activePage={currentPage}
        onNavigate={handleNavigate}
      />

      {/* =====================================================
          MAIN CONTENT
          ===================================================== */}
      <div className="main">
        {/* HEADER */}
        <Header />

        {/* ===================================================
            DASHBOARD
            =================================================== */}
        {currentPage === "Dashboard" && (
          <Dashboard
            onNewAnalysis={handleNewAnalysis}
            onNavigate={handleNavigate}
          />
        )}

        {/* ===================================================
            IMAGE RECOGNITION
            =================================================== */}
        {currentPage === "Image Recognition" && (
          <ImageClassifier />
        )}

        {/* ===================================================
            CUSTOM MODEL
            =================================================== */}
        {currentPage === "Custom Model" && (
          <CustomModel />
        )}
        {/*
        {currentPage === "Custom Model" && (
          <main>
            <div className="workspace-card">
              <div className="section-header">
                <div>
                  <h2>Custom Model Integration (Phase 3 Architecture)</h2>
                  <p>
                    Dedicated workspace reserved for custom-trained domain models (Sign Language & Gesture Recognition).
                  </p>
                </div>
                <span className="status-badge">Planned Main Project</span>
              </div>

              <div className="model-details" style={{ marginTop: "14px" }}>
                <div>
                  <span>Target Domain</span>
                  <strong>Sign Language & Hand Gestures</strong>
                </div>
                <div>
                  <span>Landmark Engine</span>
                  <strong>MediaPipe Hand Landmarker (21 Keypoints)</strong>
                </div>
                <div>
                  <span>Active Pretrained Stack</span>
                  <strong>MobileNet V2 + YOLOv8n</strong>
                </div>
                <div>
                  <span>Runtime Mode</span>
                  <strong>100% Browser Client-Side</strong>
                </div>
              </div>
            </div>
          </main>
        )}
        */}

        {/* ===================================================
            LIVE CAMERA
            =================================================== */}
        {currentPage === "Live Camera" && (
          <LiveCamera />
        )}

        {/* ===================================================
            DETECTION HISTORY
            =================================================== */}
        {currentPage === "Detection History" && (
          <DetectionHistory />
        )}

        {/* ===================================================
            AI ANALYTICS
            =================================================== */}
        {currentPage === "AI Analytics" && (
          <AIAnalytics />
        )}

        {/* ===================================================
            SETTINGS
            =================================================== */}
        {currentPage === "Settings" && (
          <Settings />
        )}
      </div>
    </div>
  );
}

export default App;
