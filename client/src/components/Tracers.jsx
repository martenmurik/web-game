import React, { useEffect, useRef, useState } from "react";
import "./Tracers.css";

const TICK_MS = 33; // server update interval

export default function Tracers({ projectiles }) {
  const idRef = useRef(0);
  const [segments, setSegments] = useState([]);

  // on each tick, drop one segment per projectile
  useEffect(() => {
    const now = Date.now();
    const newSegs = projectiles.map((p) => {
      const key = idRef.current++;
      const angleDeg = (Math.atan2(p.dir.y, p.dir.x) * 180) / Math.PI;
      return {
        key,
        x: p.x,
        y: p.y,
        angle: angleDeg + "deg",
        born: now,
      };
    });
    setSegments((prev) => [...prev, ...newSegs]);
  }, [projectiles]);

  // prune segments once older than one tick
  useEffect(() => {
    const iv = setInterval(() => {
      const cutoff = Date.now() - TICK_MS;
      setSegments((prev) => prev.filter((s) => s.born > cutoff));
    }, TICK_MS / 2);
    return () => clearInterval(iv);
  }, []);

  return (
    <div className="tracer-container">
      {segments.map((s) => (
        <div
          key={s.key}
          className="tracer-segment"
          style={{
            left: `${s.x}px`,
            top: `${s.y}px`,
            transform: `rotate(${s.angle})`,
          }}
        />
      ))}
    </div>
  );
}
