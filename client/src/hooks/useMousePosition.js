import { useState, useEffect, useRef } from "react";
//This hook tracks the mouse position relative to a specified game area element.
export default function useMousePosition(gameAreaRef) {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const frame = useRef();

  useEffect(() => {
    if (!gameAreaRef.current) return;

    const handleMouseMove = (e) => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        const { left, top } = gameAreaRef.current.getBoundingClientRect();
        const x = e.clientX - left;
        const y = e.clientY - top;
        setMousePos((prev) => (prev.x === x && prev.y === y ? prev : { x, y }));
      });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(frame.current);
    };
  }, [gameAreaRef]);

  return mousePos;
}
