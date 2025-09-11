import { useState, useEffect, useRef } from "react";

export default function useMousePosition(gameAreaRef) {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const frame = useRef(null);

  useEffect(() => {
    if (!gameAreaRef.current) return;

    const handleMouseMove = (e) => {
      // throttle into the next repaint
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        const rect = gameAreaRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // only update when the position actually changes
        setMousePos((prev) => (prev.x === x && prev.y === y ? prev : { x, y }));
      });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(frame.current);
    };
  }, []); // ← run this effect exactly once

  return mousePos;
}
