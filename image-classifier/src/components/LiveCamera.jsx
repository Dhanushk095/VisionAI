import React, { useEffect, useRef, useState } from "react";
import * as ort from "onnxruntime-web";
import { addHistoryEntry, getSettings } from "../utils/visionStorage";
import "./LiveCamera.css";

const COCO_CLASSES = [
  "person", "bicycle", "car", "motorcycle", "airplane", "bus", "train", "truck", "boat",
  "traffic light", "fire hydrant", "stop sign", "parking meter", "bench", "bird", "cat",
  "dog", "horse", "sheep", "cow", "elephant", "bear", "zebra", "giraffe", "backpack",
  "umbrella", "handbag", "tie", "suitcase", "frisbee", "skis", "snowboard", "sports ball",
  "kite", "baseball bat", "baseball glove", "skateboard", "surfboard", "tennis racket",
  "bottle", "wine glass", "cup", "fork", "knife", "spoon", "bowl", "banana", "apple",
  "sandwich", "orange", "broccoli", "carrot", "hot dog", "pizza", "donut", "cake", "chair",
  "couch", "potted plant", "bed", "dining table", "toilet", "tv", "laptop", "mouse",
  "remote", "keyboard", "cell phone", "microwave", "oven", "toaster", "sink", "refrigerator",
  "book", "clock", "vase", "scissors", "teddy bear", "hair drier", "toothbrush"
];

const MODEL_SIZE = 640;
const IOU_THRESHOLD = 0.45;

const formatLabel = (name) => name.charAt(0).toUpperCase() + name.slice(1);

function LiveCamera() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const offscreenCanvasRef = useRef(null);
  const streamRef = useRef(null);
  const animationRef = useRef(null);
  const sessionRef = useRef(null);
  const prevBoxesRef = useRef([]);
  const settingsRef = useRef(getSettings());

  const [modelReady, setModelReady] = useState(false);
  const [loadingModel, setLoadingModel] = useState(true);
  const [cameraActive, setCameraActive] = useState(false);
  const [error, setError] = useState("");
  const [detections, setDetections] = useState([]);
  const [snapshotSaved, setSnapshotSaved] = useState(false);

  // Sync live settings without restarting camera loop
  useEffect(() => {
    const syncSettings = () => {
      settingsRef.current = getSettings();
    };
    window.addEventListener("visionai-settings-updated", syncSettings);
    window.addEventListener("storage", syncSettings);
    return () => {
      window.removeEventListener("visionai-settings-updated", syncSettings);
      window.removeEventListener("storage", syncSettings);
    };
  }, []);

  // =========================================================
  // 1. LOAD YOLOV8N ONNX SESSION (LOW-RAM WASM)
  // =========================================================
  useEffect(() => {
    let cancelled = false;

    const loadYolo = async () => {
      try {
        setLoadingModel(true);
        setError("");

        ort.env.wasm.wasmPaths = `${process.env.PUBLIC_URL}/yolo/`;
        ort.env.wasm.numThreads = 1;
        ort.env.wasm.proxy = false;

        const response = await fetch(`${process.env.PUBLIC_URL}/yolo/yolov8n.onnx`);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status} loading yolov8n.onnx`);
        }
        const modelBuffer = await response.arrayBuffer();

        const session = await ort.InferenceSession.create(new Uint8Array(modelBuffer), {
          executionProviders: ["wasm"],
          graphOptimizationLevel: "all",
        });

        if (cancelled) {
          await session.release();
          return;
        }

        offscreenCanvasRef.current = document.createElement("canvas");
        offscreenCanvasRef.current.width = MODEL_SIZE;
        offscreenCanvasRef.current.height = MODEL_SIZE;

        sessionRef.current = session;
        setModelReady(true);
        setLoadingModel(false);
      } catch (err) {
        console.error("YOLOv8n load error:", err);
        if (!cancelled) {
          setError(`Failed to load YOLOv8n model: ${err.message}`);
          setLoadingModel(false);
        }
      }
    };

    loadYolo();

    return () => {
      cancelled = true;
    };
  }, []);

  // =========================================================
  // 2. START / STOP CAMERA
  // =========================================================
  const startCamera = async () => {
    try {
      setError("");
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Your browser does not support camera access.");
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 24, max: 30 },
          facingMode: "user",
        },
        audio: false,
      });

      streamRef.current = stream;
      prevBoxesRef.current = [];

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraActive(true);
      }
    } catch (err) {
      console.error("Camera error:", err);
      setError("Camera access was denied or the camera is unavailable.");
    }
  };

  const stopCamera = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    prevBoxesRef.current = [];
    setCameraActive(false);
    setDetections([]);

    const canvas = canvasRef.current;
    if (canvas) {
      canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const handleSaveSnapshot = () => {
    if (detections.length === 0) return;
    addHistoryEntry({
      label: detections[0].class,
      confidence: detections[0].score,
      source: "Live Camera",
      model: "YOLOv8n",
      inferenceMs: 95,
    });
    setSnapshotSaved(true);
    setTimeout(() => setSnapshotSaved(false), 1800);
  };

  // =========================================================
  // 3. PREPROCESS LETTERBOX FRAME (640x640)
  // =========================================================
  const preprocessFrame = (video) => {
    const offscreen = offscreenCanvasRef.current;
    const ctx = offscreen.getContext("2d", { willReadFrequently: true });
    const vw = video.videoWidth;
    const vh = video.videoHeight;

    const scale = Math.min(MODEL_SIZE / vw, MODEL_SIZE / vh);
    const nw = Math.round(vw * scale);
    const nh = Math.round(vh * scale);
    const padX = Math.floor((MODEL_SIZE - nw) / 2);
    const padY = Math.floor((MODEL_SIZE - nh) / 2);

    ctx.fillStyle = "#727272";
    ctx.fillRect(0, 0, MODEL_SIZE, MODEL_SIZE);
    ctx.drawImage(video, 0, 0, vw, vh, padX, padY, nw, nh);

    const { data } = ctx.getImageData(0, 0, MODEL_SIZE, MODEL_SIZE);
    const floatData = new Float32Array(3 * MODEL_SIZE * MODEL_SIZE);
    const area = MODEL_SIZE * MODEL_SIZE;

    for (let i = 0; i < area; i++) {
      const idx = i * 4;
      floatData[i] = data[idx] / 255.0;
      floatData[i + area] = data[idx + 1] / 255.0;
      floatData[i + area * 2] = data[idx + 2] / 255.0;
    }

    return {
      tensor: new ort.Tensor("float32", floatData, [1, 3, MODEL_SIZE, MODEL_SIZE]),
      scale,
      padX,
      padY,
    };
  };

  // =========================================================
  // 4. NMS + BOX SMOOTHING
  // =========================================================
  const computeIoU = (a, b) => {
    const x1 = Math.max(a[0], b[0]);
    const y1 = Math.max(a[1], b[1]);
    const x2 = Math.min(a[0] + a[2], b[0] + b[2]);
    const y2 = Math.min(a[1] + a[3], b[1] + b[3]);
    const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
    const union = a[2] * a[3] + b[2] * b[3] - inter;
    return union > 0 ? inter / union : 0;
  };

  const smoothBoxes = (currentBoxes) => {
    const prevBoxes = prevBoxesRef.current;
    if (prevBoxes.length === 0) {
      prevBoxesRef.current = currentBoxes;
      return currentBoxes;
    }

    const smoothed = currentBoxes.map((box) => {
      const match = prevBoxes.find(
        (p) => p.class === box.class && computeIoU(p.bbox, box.bbox) > 0.45
      );
      if (!match) return box;

      return {
        ...box,
        score: box.score * 0.7 + match.score * 0.3,
        bbox: [
          box.bbox[0] * 0.65 + match.bbox[0] * 0.35,
          box.bbox[1] * 0.65 + match.bbox[1] * 0.35,
          box.bbox[2] * 0.65 + match.bbox[2] * 0.35,
          box.bbox[3] * 0.65 + match.bbox[3] * 0.35,
        ],
      };
    });

    prevBoxesRef.current = smoothed;
    return smoothed;
  };

  const postprocessOutput = (outputTensor, scale, padX, padY, vw, vh) => {
    const { confidenceThreshold, maxDetections } = settingsRef.current;
    const data = outputTensor.data;
    const dims = outputTensor.dims;
    const numClasses = COCO_CLASSES.length;
    const candidates = [];

    const isChannelsFirst = dims[1] === 84;
    const numBoxes = isChannelsFirst ? dims[2] : dims[1];

    const getVal = (boxIdx, channelIdx) =>
      isChannelsFirst
        ? data[channelIdx * numBoxes + boxIdx]
        : data[boxIdx * 84 + channelIdx];

    for (let i = 0; i < numBoxes; i++) {
      let maxScore = 0;
      let classId = -1;

      for (let c = 0; c < numClasses; c++) {
        const score = getVal(i, 4 + c);
        if (score > maxScore) {
          maxScore = score;
          classId = c;
        }
      }

      if (maxScore < confidenceThreshold) continue;

      let cx = getVal(i, 0);
      let cy = getVal(i, 1);
      let w = getVal(i, 2);
      let h = getVal(i, 3);

      if (cx <= 1 && cy <= 1 && w <= 1 && h <= 1) {
        cx *= MODEL_SIZE;
        cy *= MODEL_SIZE;
        w *= MODEL_SIZE;
        h *= MODEL_SIZE;
      }

      const x1 = Math.max(0, (cx - w / 2 - padX) / scale);
      const y1 = Math.max(0, (cy - h / 2 - padY) / scale);
      const bw = Math.min(vw - x1, w / scale);
      const bh = Math.min(vh - y1, h / scale);

      candidates.push({
        class: formatLabel(COCO_CLASSES[classId] || "object"),
        score: maxScore,
        bbox: [x1, y1, bw, bh],
      });
    }

    candidates.sort((a, b) => b.score - a.score);
    const finalBoxes = [];

    while (candidates.length > 0 && finalBoxes.length < maxDetections) {
      const current = candidates.shift();
      finalBoxes.push(current);

      for (let i = candidates.length - 1; i >= 0; i--) {
        if (
          candidates[i].class === current.class &&
          computeIoU(current.bbox, candidates[i].bbox) > IOU_THRESHOLD
        ) {
          candidates.splice(i, 1);
        }
      }
    }

    return smoothBoxes(finalBoxes);
  };

  // =========================================================
  // 5. LIVE DETECTION LOOP
  // =========================================================
  useEffect(() => {
    if (!modelReady || !cameraActive) return;

    let running = true;
    let isInferencing = false;
    let lastInferTime = 0;

    const runLoop = async (timestamp) => {
      if (!running) return;
      animationRef.current = requestAnimationFrame(runLoop);

      if (document.hidden || isInferencing || timestamp - lastInferTime < 100) {
        return;
      }

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const session = sessionRef.current;

      if (!video || !canvas || !session || video.readyState < 2) return;

      isInferencing = true;
      lastInferTime = timestamp;

      try {
        const { tensor, scale, padX, padY } = preprocessFrame(video);
        const results = await session.run({ [session.inputNames[0]]: tensor });
        const outputTensor = results[session.outputNames[0]];

        const boxes = postprocessOutput(
          outputTensor,
          scale,
          padX,
          padY,
          video.videoWidth,
          video.videoHeight
        );

        tensor.dispose();
        outputTensor.dispose();

        if (running) {
          setDetections(boxes);
          drawBoxes(boxes, video, canvas);
        }
      } catch (err) {
        console.error("YOLOv8n inference error:", err);
      } finally {
        isInferencing = false;
      }
    };

    animationRef.current = requestAnimationFrame(runLoop);

    return () => {
      running = false;
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [modelReady, cameraActive]);

  // =========================================================
  // 6. DRAW BOUNDING BOXES ON CANVAS
  // =========================================================
  const drawBoxes = (predictions, video, canvas) => {
    const ctx = canvas.getContext("2d");
    const { videoWidth, videoHeight } = video;
    const { boxColor, personBoxColor } = settingsRef.current;

    if (!videoWidth || !videoHeight) return;

    if (canvas.width !== videoWidth || canvas.height !== videoHeight) {
      canvas.width = videoWidth;
      canvas.height = videoHeight;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    predictions.forEach((pred) => {
      const [x, y, width, height] = pred.bbox;
      const confidence = Math.round(pred.score * 100);
      const color = pred.class === "Person" ? personBoxColor : boxColor;

      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, width, height);

      const label = `${pred.class} ${confidence}%`;
      ctx.font = "bold 14px Arial";
      const textWidth = ctx.measureText(label).width;
      const labelY = Math.max(0, y - 24);

      ctx.fillStyle = color;
      ctx.fillRect(x, labelY, textWidth + 14, 24);

      ctx.fillStyle = "#ffffff";
      ctx.fillText(label, x + 7, labelY + 17);
    });
  };

  // =========================================================
  // 7. CLEANUP ON UNMOUNT
  // =========================================================
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      if (sessionRef.current) {
        sessionRef.current.release();
      }
    };
  }, []);

  return (
    <div className="live-camera-page">
      <div className="live-camera-header">
        <div>
          <div className="live-camera-label">VISIONAI • REAL-TIME DETECTION</div>
          <h1>Live Camera</h1>
          <p>
            Multi-object real-time localization and classification powered by YOLOv8n.
          </p>
        </div>

        <div className="live-camera-status">
          <span
            className={
              loadingModel
                ? "status-indicator loading"
                : modelReady
                ? "status-indicator ready"
                : "status-indicator error"
            }
          />
          {loadingModel
            ? "Loading YOLOv8n..."
            : modelReady
            ? "YOLOv8n Ready (80 Classes)"
            : "Model Error"}
        </div>
      </div>

      {error && <div className="camera-error">{error}</div>}

      <div className="camera-workspace">
        <div className="camera-card">
          <div className="camera-view">
            <video ref={videoRef} className="camera-video" muted playsInline />
            <canvas ref={canvasRef} className="detection-canvas" />

            {!cameraActive && (
              <div className="camera-placeholder">
                <div className="camera-placeholder-icon">CAM</div>
                <h2>Camera is not active</h2>
                <p>Start your camera to begin real-time multi-object detection.</p>
              </div>
            )}
          </div>

          <div className="camera-controls">
            {!cameraActive ? (
              <button
                className="camera-start-button"
                onClick={startCamera}
                disabled={loadingModel || !modelReady}
              >
                {loadingModel ? "Loading YOLOv8n..." : "Start Camera"}
              </button>
            ) : (
              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="camera-start-button"
                  disabled={detections.length === 0}
                  onClick={handleSaveSnapshot}
                >
                  {snapshotSaved ? "Saved to History!" : "Save Snapshot"}
                </button>
                <button className="camera-stop-button" onClick={stopCamera}>
                  Stop Camera
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="detection-card">
          <div className="detection-card-header">
            <div>
              <span>ACTIVE BOUNDING BOXES</span>
              <h2>Detected Objects</h2>
            </div>
            <strong>{detections.length}</strong>
          </div>

          {detections.length === 0 ? (
            <div className="no-detections">
              <div>—</div>
              <p>Hold up a book, phone, bottle, cup, or step into frame.</p>
            </div>
          ) : (
            <div className="detection-list">
              {detections.map((detection, index) => (
                <div className="detection-item" key={`${detection.class}-${index}`}>
                  <div>
                    <strong>{detection.class}</strong>
                    <span>{Math.round(detection.score * 100)}% confidence</span>
                  </div>

                  <div className="detection-confidence">
                    <div
                      style={{
                        width: `${Math.min(100, detection.score * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default LiveCamera;
