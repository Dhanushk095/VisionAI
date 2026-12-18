# VisionAI: Browser-Based AI Image Recognition & Real-Time Object Detection

VisionAI is a privacy-first, 100% client-side computer vision web application built with **React**, **TensorFlow.js**, and **ONNX Runtime Web**. All image classification, custom model inference, and live webcam object detection run directly inside the browser—no images or video frames are uploaded to any server.

## Features

- **Image Recognition:** Classifies static images across 1,000 ImageNet categories using TensorFlow.js and MobileNet V2 (WebGL/CPU).
- **Custom Model Workspace:** Runs a fine-tuned 13-class MobileNetV2 model exported to ONNX format (`Bird`, `Cat`, `Dog`, `Hello`, `No`, `Rs10`, `Rs20`, `Rs50`, `Rs100`, `Rs200`, `Rs500`, `Yes`, `Yo`) with ~41 ms local inference.
- **Live Camera Detection:** Real-time multi-object detection across 80 COCO classes using YOLOv8n via ONNX Runtime Web (WASM SIMD), with bounding boxes and snapshot saving.
- **Detection History & AI Analytics:** Persists logs in browser Local Storage with search, mode filtering, JSON export, latency tracking, and engine utilization stats.
- **Settings:** Adjustable confidence threshold, max simultaneous detections, bounding box color, theme (Dark Space / Light), and auto-save toggle.

---

## Project Structure

```text
VisionAI/
├── image-classifier/          # React frontend & browser inference app
│   ├── public/yolo/           # ONNX models & WASM runtime binaries
│   └── src/                   # UI components & visionStorage.js
├── VisionAI_Training/         # Python scripts for custom model training & ONNX export
│   └── train.py               # Fine-tunes MobileNetV2 on your custom dataset
└── .gitignore                 # Excludes venv/, node_modules/, and raw datasets
