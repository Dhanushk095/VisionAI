import React from "react";
import "./Dashboard.css";
import DotGridBackground from "./DotGridBackground";

export default function Dashboard({ onNewAnalysis, onNavigate }) {
  return (
    <>
      {/* BACKGROUND */}
      <DotGridBackground />

      {/* DASHBOARD CONTENT */}
      <main className="dashboard-content">

        {/* HERO */}
        <section className="hero-section">

          <div className="hero-content">

            <span className="eyebrow">
              VISIONAI • COMPUTER VISION
            </span>

            <h2>
              See. Analyze.
              <br />
              Understand.
            </h2>

            <p>
              Analyze images using AI-powered
              computer vision directly in your
              browser with TensorFlow.js and
              MobileNet V2.
            </p>

            <button
              className="primary-button"
              type="button"
              onClick={onNewAnalysis}
            >
              + New Analysis
            </button>

            <div className="engine-status">
              <span />
              AI Engine Ready
            </div>

          </div>

          {/* HERO VISUAL */}
          <div className="hero-visual">

            <div className="visual-orbit orbit-one" />

            <div className="visual-orbit orbit-two" />

            <div className="visual-core">
              <strong>VISION</strong>
              <span>AI</span>
            </div>

          </div>

        </section>


        {/* FLASHCARDS */}
        <section className="stats-grid">

          <div className="glass-card">

            <div className="card-label">
              AI
              <br />
              ANALYSIS ENGINE
            </div>

            <h3>
              MobileNet V2
            </h3>

            <p>
              Pre-trained image
              classification model
            </p>

          </div>


          <div className="glass-card">

            <div className="card-label">
              TF
              <br />
              AI RUNTIME
            </div>

            <h3>
              TensorFlow.js
            </h3>

            <p>
              Machine learning running
              in the browser
            </p>

          </div>


          <div className="glass-card">

            <div className="card-label">
              CS
              <br />
              PROCESSING
            </div>

            <h3>
              Client Side
            </h3>

            <p>
              Images are processed
              locally
            </p>

          </div>


          <div className="glass-card status-card">

            <div className="card-label success">
              ✓
              <br />
              MODEL STATUS
            </div>

            <h3>
              Ready
            </h3>

            <p>
              AI engine available
            </p>

          </div>

        </section>


        {/* FEATURES */}
        <section className="features-section">

          <span className="section-label">
            THE VISION STACK
          </span>

          <h2>
            Everything you need to analyze
            images.
          </h2>

          <p className="section-description">
            Powerful browser-based computer
            vision tools designed for fast and
            private analysis.
          </p>


          <div className="feature-grid">

            {/* IMAGE RECOGNITION */}
            <div className="feature-card recognition-card">

              <div className="feature-icon">
                AI
              </div>

              <span className="feature-label">
                CORE FEATURE
              </span>

              <h3>
                Image Recognition
              </h3>

              <p>
                Upload an image and let MobileNet
                V2 identify its contents using
                AI-powered image classification.
              </p>

              <button
                className="secondary-button"
                type="button"
                onClick={onNewAnalysis}
              >
                Open Image Recognition →
              </button>

            </div>


            {/* CUSTOM MODEL */}
            <div className="feature-card custom-card">

              <div className="feature-icon purple">
                ML
              </div>

              <span className="feature-label">
                PLANNED FEATURE
              </span>

              <h3>
                Custom Model
              </h3>

              <p>
                Use your own trained model for
                specialized image recognition.
              </p>

              <button
                className="secondary-button"
                type="button"
                onClick={() => onNavigate("Custom Model")}
              >
                Open Custom Model →
              </button>

            </div>


            {/* OBJECT DETECTION */}
            <div className="feature-card detection-card">

              <div className="feature-icon cyan">
                CV
              </div>

              <span className="feature-label">
                COMPUTER VISION
              </span>

              <h3>
                Object Detection
              </h3>

              <p>
                Detect multiple objects inside an
                image with visual confidence
                indicators.
              </p>

              <button
                className="secondary-button"
                type="button"
                onClick={() => onNavigate("Live Camera")}
              >
                Open Live Camera →
              </button>

            </div>

          </div>

        </section>

      </main>
    </>
  );
}