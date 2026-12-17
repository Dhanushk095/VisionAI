import React, { useState } from "react";
import "./Header.css";

function Header() {
  const [darkMode, setDarkMode] = useState(true);
  const [showProfile, setShowProfile] = useState(false);

  const handleTheme = () => {
    setDarkMode((previousMode) => !previousMode);
    document.body.classList.toggle("light-theme");
  };

  return (
    <header className="app-header">

      {/* LEFT SIDE */}
      <div className="header-left">
        <h1>AI Image Recognition</h1>

        <p>
          Analyze images instantly using TensorFlow.js and MobileNet
        </p>
      </div>

      {/* RIGHT SIDE */}
      <div className="header-right">

        <span className="model-badge">
          MobileNet V2
        </span>

        <span className="status-badge">
          <span className="status-dot" />
          Model Ready
        </span>

        {/* THEME BUTTON */}
        <button
          type="button"
          className="theme-button"
          onClick={handleTheme}
          aria-label="Toggle theme"
        >
          {darkMode ? "☀" : "☾"}
        </button>

        {/* PROFILE BUTTON */}
        <button
          type="button"
          className="profile-button"
          onClick={() => setShowProfile((previous) => !previous)}
          aria-label="Open profile"
        >
          D
        </button>

        {/* PROFILE POPUP */}
        {showProfile && (
          <div className="profile-popup">

            <strong>VisionAI User</strong>

            <span>AI Dashboard</span>

            <button
              type="button"
              onClick={() => setShowProfile(false)}
            >
              Close
            </button>

          </div>
        )}

      </div>

    </header>
  );
}

export default Header;