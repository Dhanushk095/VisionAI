import React, { useEffect, useRef } from "react";

export default function DotGridBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    let width = 0;
    let height = 0;
    let animationFrame;
    let previousTime = 0;
    let globalAngle = 0;

    const mouse = {
      x: -9999,
      y: -9999,
      smoothX: -9999,
      smoothY: -9999,
      active: false,
    };

    // ==============================
    // DOT SETTINGS (SUBTLE UPGRADE)
    // ==============================
    const DOT_SIZE = 1.8;          // Slightly crisper than 1.5 without looking oversized
    const DOT_SPACING = 25;
    const IMPACT_RADIUS = 175;     // Slightly wider reach than 150
    const IMPACT_RADIUS_SQ = IMPACT_RADIUS * IMPACT_RADIUS;
    const ORBIT_SPEED = 2.1;       // Slightly livelier swirl than 1.5
    const SCALE_ON_HOVER = 2.2;

    const dots = [];

    const smoothstep = (t) => {
      t = Math.max(0, Math.min(1, t));
      return t * t * (3 - 2 * t);
    };

    const buildDots = () => {
      dots.length = 0;

      const cols = Math.ceil(width / DOT_SPACING) + 2;
      const rows = Math.ceil(height / DOT_SPACING) + 2;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const bx = col * DOT_SPACING;
          const by = row * DOT_SPACING;

          dots.push({
            bx,
            by,
            x: bx,
            y: by,
            influence: 0,
            inclination: Math.random() * Math.PI,
            ascension: Math.random() * Math.PI * 2,
            phase: Math.random() * Math.PI * 2,
            speed: 0.75 + Math.random() * 0.6,
          });
        }
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * dpr;
      canvas.height = height * dpr;

      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      buildDots();
    };

    const updateMouse = (event) => {
      mouse.x = event.clientX;
      mouse.y = event.clientY;
      if (!mouse.active) {
        mouse.smoothX = event.clientX;
        mouse.smoothY = event.clientY;
      }
      mouse.active = true;
    };

    const mouseLeave = (event) => {
      if (!event.relatedTarget) {
        mouse.active = false;
        mouse.x = -9999;
        mouse.y = -9999;
      }
    };

    window.addEventListener("mousemove", updateMouse, { passive: true });
    window.addEventListener("mouseout", mouseLeave);
    window.addEventListener("resize", resize);

    resize();

    const draw = (time) => {
      animationFrame = requestAnimationFrame(draw);

      const delta = Math.min((time - (previousTime || time)) / 1000, 0.05);
      previousTime = time;
      globalAngle += ORBIT_SPEED * delta;

      if (mouse.active) {
        mouse.smoothX += (mouse.x - mouse.smoothX) * 0.28;
        mouse.smoothY += (mouse.y - mouse.smoothY) * 0.28;
      } else {
        mouse.smoothX = -9999;
        mouse.smoothY = -9999;
      }

      ctx.clearRect(0, 0, width, height);

      const isLightTheme = document.body.classList.contains("light-theme");
      const dotColor = isLightTheme ? "35, 38, 48" : "255, 255, 255";

      for (let i = 0; i < dots.length; i++) {
        const dot = dots[i];
        const dx = dot.bx - mouse.smoothX;
        const dy = dot.by - mouse.smoothY;
        const distSq = dx * dx + dy * dy;

        let targetInfluence = 0;
        if (mouse.active && distSq < IMPACT_RADIUS_SQ) {
          const distance = Math.sqrt(distSq);
          targetInfluence = smoothstep(1 - distance / IMPACT_RADIUS);
        }

        // Smooth decay so dots glide back gently instead of snapping
        dot.influence += (targetInfluence - dot.influence) * 0.18;

        let targetX = dot.bx;
        let targetY = dot.by;
        let depthScale = 1;

        if (dot.influence > 0.004) {
          const theta = globalAngle * dot.speed + dot.phase;
          const orbitRadius = DOT_SPACING * 0.85 * dot.influence;

          const cosA = Math.cos(dot.ascension);
          const sinA = Math.sin(dot.ascension);
          const cosI = Math.cos(dot.inclination);
          const sinI = Math.sin(dot.inclination);

          const localX = Math.cos(theta);
          const localY = Math.sin(theta) * cosI;
          const depth = Math.sin(theta) * sinI;

          targetX = dot.bx + (localX * cosA - localY * sinA) * orbitRadius;
          targetY = dot.by + (localX * sinA + localY * cosA) * orbitRadius;
          depthScale = 0.78 + 0.24 * ((depth + 1) / 2);
        }

        dot.x += (targetX - dot.x) * 0.25;
        dot.y += (targetY - dot.y) * 0.25;

        const scale = (1 + (SCALE_ON_HOVER - 1) * dot.influence) * depthScale;
        const opacity = (0.32 + 0.68 * dot.influence) * depthScale;
        const radius = (DOT_SIZE / 2) * scale;

        // Soft lightweight glow ring (much faster than ctx.shadowBlur)
        if (dot.influence > 0.1) {
          ctx.beginPath();
          ctx.arc(dot.x, dot.y, radius * 2.1, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${dotColor}, ${dot.influence * 0.16})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${dotColor}, ${opacity})`;
        ctx.fill();
      }
    };

    animationFrame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener("mousemove", updateMouse);
      window.removeEventListener("mouseout", mouseLeave);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="dot-grid-background" />;
}
