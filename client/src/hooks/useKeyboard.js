import { useRef, useEffect } from "react";

export default function useKeyboard() {
  const keys = useRef({});

  useEffect(() => {
    const down = (e) => {
      keys.current[e.code.toLowerCase()] = true;
    };
    const up = (e) => {
      keys.current[e.code.toLowerCase()] = false;
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);

    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  return keys;
}
