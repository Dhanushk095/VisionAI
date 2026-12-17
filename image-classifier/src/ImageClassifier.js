import React, { useEffect, useRef, useState } from "react";
import "@tensorflow/tfjs";
import * as mobilenet from "@tensorflow-models/mobilenet";
import "./App.css";
import { addHistoryEntry } from "./utils/visionStorage";

function ImageClassifier() {
  const [classificationModel, setClassificationModel] = useState(null);
  const [image, setImage] = useState(null);
  const [imageInfo, setImageInfo] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [loadingModel, setLoadingModel] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [inferenceTime, setInferenceTime] = useState(null);

  const imageRef = useRef(null);

  useEffect(() => {
    const loadModel = async () => {
      try {
        console.log("Loading MobileNet V2...");
        const model = await mobilenet.load();
        setClassificationModel(model);
        setLoadingModel(false);
        console.log("MobileNet V2 loaded successfully.");
      } catch (error) {
        console.error("Error loading MobileNet:", error);
        setLoadingModel(false);
      }
    };
    loadModel();
  }, []);

  const handleImageChange = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const imageURL = URL.createObjectURL(file);
    setImage(imageURL);
    setPredictions([]);
    setInferenceTime(null);

    setImageInfo({
      name: file.name,
      type: file.type,
      size: (file.size / (1024 * 1024)).toFixed(2),
      width: null,
      height: null,
    });
  };

  const classifyImage = async () => {
    if (!classificationModel || !image || !imageRef.current) {
      console.log("Model or image is not ready.");
      return;
    }

    setAnalyzing(true);
    setPredictions([]);
    setInferenceTime(null);

    await new Promise((resolve) => setTimeout(resolve, 100));

    try {
      const img = imageRef.current;

      if (!img.complete || img.naturalWidth === 0) {
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });
      }

      const startTime = performance.now();
      const results = await classificationModel.classify(img, 5);
      const endTime = performance.now();
      const elapsedMs = Math.round(endTime - startTime);

      setPredictions(results);
      setInferenceTime(elapsedMs);

      setImageInfo((previousInfo) => ({
        ...previousInfo,
        width: img.naturalWidth,
        height: img.naturalHeight,
      }));

      if (results && results.length > 0) {
        const topLabel = results[0].className.split(",")[0].trim();
        addHistoryEntry({
          label: topLabel.charAt(0).toUpperCase() + topLabel.slice(1),
          confidence: results[0].probability,
          source: "Image Recognition",
          model: "MobileNet V2",
          inferenceMs: elapsedMs,
        });
      }
    } catch (error) {
      console.error("Image analysis error:", error);
    }

    setAnalyzing(false);
  };

  const resetAnalysis = () => {
    setImage(null);
    setPredictions([]);
    setImageInfo(null);
    setInferenceTime(null);
  };

  const highestConfidence =
    predictions.length > 0
      ? (predictions[0].probability * 100).toFixed(1)
      : "--";

  return (
    <main>
      <section className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">INFERENCE TIME</span>
          <strong>{inferenceTime !== null ? `${inferenceTime} ms` : "--"}</strong>
          <small>Browser AI processing</small>
        </div>

        <div className="stat-card">
          <span className="stat-label">MODEL STATUS</span>
          <strong>{loadingModel ? "Loading..." : "Ready"}</strong>
          <small>{loadingModel ? "Loading MobileNet" : "MobileNet V2 ready"}</small>
        </div>

        <div className="stat-card">
          <span className="stat-label">PREDICTIONS</span>
          <strong>{predictions.length}</strong>
          <small>MobileNet results</small>
        </div>

        <div className="stat-card">
          <span className="stat-label">TOP CONFIDENCE</span>
          <strong>{highestConfidence}%</strong>
          <small>Top prediction</small>
        </div>
      </section>

      <section className="workspace-grid">
        <div className="workspace-card">
          <div className="section-header">
            <div>
              <h2>Image Workspace</h2>
              <p>Upload an image for AI-powered analysis</p>
            </div>

            {image && (
              <button className="clear-button" onClick={resetAnalysis}>
                Clear
              </button>
            )}
          </div>

          <div className="upload-area" style={{ position: "relative" }}>
            {!image ? (
              <>
                <div className="upload-icon">↑</div>
                <h3>Drop image here</h3>
                <p>Upload JPEG, PNG, or WEBP images</p>
                <label className="upload-button">
                  Choose Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    hidden
                  />
                </label>
              </>
            ) : (
              <div
                className="image-preview-container"
                style={{ position: "relative", display: "inline-block" }}
              >
                <img
                  ref={imageRef}
                  src={image}
                  alt="Selected"
                  className="main-image"
                />
              </div>
            )}
          </div>

          {image && (
            <div className="selected-file">
              <div>
                <strong>{imageInfo?.name}</strong>
                <small>
                  {imageInfo?.size} MB
                  {" • "}
                  {imageInfo?.type}
                </small>
              </div>

              <button
                className="analyze-button"
                onClick={classifyImage}
                disabled={analyzing || loadingModel}
              >
                {analyzing ? (
                  <>
                    <span className="loading-spinner"></span>
                    Analyzing...
                  </>
                ) : loadingModel ? (
                  "Loading Model..."
                ) : (
                  "Analyze Image"
                )}
              </button>
            </div>
          )}
        </div>

        <div className="insights-column">
          <div className="workspace-card">
            <div className="section-header">
              <div>
                <h2>AI Insights</h2>
                <p>MobileNet V2 predictions</p>
              </div>
            </div>

            {predictions.length === 0 ? (
              <div className="empty-state">
                <span>AI</span>
                <p>Analyze an image to see classification results.</p>
              </div>
            ) : (
              <div className="prediction-list">
                {predictions.map((prediction, index) => {
                  const confidence = prediction.probability * 100;
                  return (
                    <div className="prediction-item" key={index}>
                      <div className="prediction-top">
                        <span>{prediction.className}</span>
                        <strong>{confidence.toFixed(1)}%</strong>
                      </div>
                      <div className="confidence-bar">
                        <div
                          className="confidence-fill"
                          style={{ width: `${confidence}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="workspace-card">
            <div className="section-header">
              <div>
                <h2>Model Architecture</h2>
              </div>
            </div>

            <div className="model-details">
              <div>
                <span>Classification</span>
                <strong>MobileNet V2</strong>
              </div>
              <div>
                <span>Framework</span>
                <strong>TensorFlow.js</strong>
              </div>
              <div>
                <span>Environment</span>
                <strong>Client Side</strong>
              </div>
              <div>
                <span>Processing</span>
                <strong>Browser AI</strong>
              </div>
            </div>
          </div>

          <div className="workspace-card">
            <div className="section-header">
              <div>
                <h2>Image Data</h2>
              </div>
            </div>

            <div className="image-data">
              <div>
                <span>File Name</span>
                <strong>{imageInfo?.name || "--"}</strong>
              </div>
              <div>
                <span>Type</span>
                <strong>{imageInfo?.type || "--"}</strong>
              </div>
              <div>
                <span>Dimensions</span>
                <strong>
                  {imageInfo?.width
                    ? `${imageInfo.width} × ${imageInfo.height}`
                    : "--"}
                </strong>
              </div>
              <div>
                <span>Size</span>
                <strong>
                  {imageInfo?.size ? `${imageInfo.size} MB` : "--"}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default ImageClassifier;
