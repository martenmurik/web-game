import React, { useEffect, useState, useRef } from "react";

const FPSCounter = () => {
  const [fps, setFps] = useState(0);
  const frameCount = useRef(0);
  const lastTime = useRef(performance.now());
  const smoothing = useRef(0);

  useEffect(() => {
    let animationFrameId;

    const tick = () => {
      frameCount.current += 1;
      const now = performance.now();
      const delta = now - lastTime.current;

      if (delta >= 1000) {
        // Calculate FPS and apply smoothing
        const currentFps = (frameCount.current * 1000) / delta;
        smoothing.current = smoothing.current
          ? smoothing.current * 0.9 + currentFps * 0.1
          : currentFps;
        setFps(Math.round(smoothing.current));

        frameCount.current = 0;
        lastTime.current = now;
      }

      animationFrameId = requestAnimationFrame(tick);
    };

    animationFrameId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        top: 10,
        right: 10,
        padding: "5px 10px",
        backgroundColor: "rgba(0,0,0,0.6)",
        color: "#0f0",
        fontFamily: "monospace",
        fontWeight: "bold",
        borderRadius: "5px",
        zIndex: 1000,
      }}
    >
      FPS: {fps}
    </div>
  );
};

export default FPSCounter;
