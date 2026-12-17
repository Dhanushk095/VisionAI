import React, { useEffect, useRef, useState } from "react";
import * as ort from "onnxruntime-web";
import { addHistoryEntry } from "../utils/visionStorage";

const IMG_SIZE = 224;

export default function CustomModel() {
  const [session, setSession] = useState(null);
  const [classNames, setClassNames] = useState([]);
  const [loadingModel, setLoadingModel] = useState(true);
  const [modelError, setModelError] = useState("");

  const [image, setImage] = useState(null);
  const [imageInfo, setImageInfo] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [inferenceTime, setInferenceTime] = useState(null);

  const imageRef = useRef(null);

  // =========================================================
  // 1. LOAD CUSTOM ONNX MODEL & CLASS NAMES
  // =========================================================
  useEffect(() => {
    let cancelled = false;
    let activeSession = null;

    const loadCustomModel = async () => {
      try {
        setLoadingModel(true);
        setModelError("");

        ort.env.wasm.wasmPaths = `${process.env.PUBLIC_URL}/yolo/`;
        ort.env.wasm.numThreads = 1;
        ort.env.wasm.proxy = false;

        const [classesRes, modelRes] = await Promise.all([
          fetch(`${process.env.PUBLIC_URL}/custom_model/class_names.json`),
          fetch(`${process.env.PUBLIC_URL}/custom_model/custom_model.onnx`),
        ]);

        if (!classesRes.ok) {
          throw new Error("Could not load custom_model/class_names.json");
        }
        if (!modelRes.ok) {
          throw new Error("Could not load custom_model/custom_model.onnx");
        }

        const names = await classesRes.json();
        const buffer = await modelRes.arrayBuffer();

        const onnxSession = await ort.InferenceSession.create(
          new Uint8Array(buffer),
          {
            executionProviders: ["wasm"],
            graphOptimizationLevel: "all",
          }
        );

        if (cancelled) {
          await onnxSession.release();
          return;
        }

        activeSession = onnxSession;
        setClassNames(names);
        setSession(onnxSession);
        setLoadingModel(false);
      } catch (err) {
        console.error("Custom model load error:", err);
        if (!cancelled) {
          setModelError(err.message);
          setLoadingModel(false);
        }
      }
    };

    loadCustomModel();

    return () => {
      cancelled = true;
      if (activeSession) {
        activeSession.release();
      }
    };
  }, []);

  // =========================================================
  // 2. IMAGE UPLOAD HANDLER
  // =========================================================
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

  // =========================================================
  // 3. RUN CUSTOM MODEL INFERENCE (NHWC [1, 224, 224, 3], 0..255)
  // =========================================================
  const classifyCustomImage = async () => {
    if (!session || !image || !imageRef.current) return;

    setAnalyzing(true);
    setPredictions([]);
    setInferenceTime(null);

    await new Promise((resolve) => setTimeout(resolve, 60));

    try {
      const img = imageRef.current;
      if (!img.complete || img.naturalWidth === 0) {
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });
      }

      const startTime = performance.now();

      const canvas = document.createElement("canvas");
      canvas.width = IMG_SIZE;
      canvas.height = IMG_SIZE;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, IMG_SIZE, IMG_SIZE);

      const { data } = ctx.getImageData(0, 0, IMG_SIZE, IMG_SIZE);
      const floatData = new Float32Array(IMG_SIZE * IMG_SIZE * 3);
      

      for (let i = 0, j = 0; i < data.length; i += 4, j += 3) {
        floatData[j] = data[i];
        floatData[j + 1] = data[i + 1];
        floatData[j + 2] = data[i + 2];
      }

      const inputTensor = new ort.Tensor("float32", floatData, [
        1,
        IMG_SIZE,
        IMG_SIZE,
        3,
      ]);

      const results = await session.run({
        [session.inputNames[0]]: inputTensor,
      });
      const outputTensor = results[session.outputNames[0]];
      const probs = Array.from(outputTensor.data);

      inputTensor.dispose();
      outputTensor.dispose();

      const endTime = performance.now();
      const elapsedMs = Math.round(endTime - startTime);

      const ranked = probs
        .map((probability, idx) => ({
          className: classNames[idx] || `Class ${idx}`,
          probability,
        }))
        .sort((a, b) => b.probability - a.probability)
        .slice(0, 5);

      setPredictions(ranked);
      setInferenceTime(elapsedMs);
      setImageInfo((prev) => ({
        ...prev,
        width: img.naturalWidth,
        height: img.naturalHeight,
      }));

      if (ranked.length > 0) {
        addHistoryEntry({
          label: ranked[0].className,
          confidence: ranked[0].probability,
          source: "Custom Model",
          model: "Custom MobileNetV2 (13-Class)",
          inferenceMs: elapsedMs,
        });
      }
    } catch (err) {
      console.error("Custom model inference error:", err);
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
          <small>Custom ONNX runtime</small>
        </div>

        <div className="stat-card">
          <span className="stat-label">CUSTOM MODEL STATUS</span>
          <strong>
            {loadingModel ? "Loading..." : modelError ? "Error" : "Ready"}
          </strong>
          <small>
            {modelError
              ? "Check custom_model.onnx"
              : `${classNames.length || 13} trained classes`}
          </small>
        </div>

        <div className="stat-card">
          <span className="stat-label">ARCHITECTURE</span>
          <strong>MobileNetV2</strong>
          <small>Fine-tuned transfer learning</small>
        </div>

        <div className="stat-card">
          <span className="stat-label">TOP CONFIDENCE</span>
          <strong>{highestConfidence}%</strong>
          <small>Custom prediction score</small>
        </div>
      </section>

      {modelError && (
        <div
          className="workspace-card"
          style={{
            marginBottom: "16px",
            borderColor: "rgba(255, 100, 100, 0.45)",
            color: "#ff8585",
          }}
        >
          <strong>Model Load Notice:</strong> {modelError} — Make sure{" "}
          <code>custom_model.onnx</code> is exported inside{" "}
          <code>public/custom_model/</code>.
        </div>
      )}

      <section className="workspace-grid">
        <div className="workspace-card">
          <div className="section-header">
            <div>
              <h2>Custom Model Workspace</h2>
              <p>Test your 13-class fine-tuned MobileNetV2 model on custom images</p>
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
                <div className="upload-icon">◆</div>
                <h3>Upload custom test image</h3>
                <p>Supports JPEG, PNG, or WEBP images matching your 13 dataset classes</p>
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
                  alt="Selected custom test"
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
                  {imageInfo?.size} MB • {imageInfo?.type}
                </small>
              </div>

              <button
                className="analyze-button"
                onClick={classifyCustomImage}
                disabled={analyzing || loadingModel || !!modelError}
              >
                {analyzing ? (
                  <>
                    <span className="loading-spinner"></span>
                    Classifying...
                  </>
                ) : loadingModel ? (
                  "Loading Model..."
                ) : (
                  "Run Custom Model"
                )}
              </button>
            </div>
          )}
        </div>

        <div className="insights-column">
          <div className="workspace-card">
            <div className="section-header">
              <div>
                <h2>Custom Predictions</h2>
                <p>Top 5 probabilities across your 13 classes</p>
              </div>
            </div>

            {predictions.length === 0 ? (
              <div className="empty-state">
                <span>13C</span>
                <p>Upload an image and click Run Custom Model to test your trained weights.</p>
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
                <h2>Trained Dataset Classes ({classNames.length})</h2>
                <p>Loaded from class_names.json</p>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {classNames.map((cls) => (
                <span
                  key={cls}
                  style={{
                    padding: "5px 9px",
                    borderRadius: "6px",
                    fontSize: "11px",
                    fontWeight: 600,
                    background: "rgba(13, 14, 19, 0.14)",
                    color: "#8eaaff",
                    border: "1px solid rgba(101, 119, 255, 0.25)",
                  }}
                >
                  {cls}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
