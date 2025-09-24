import { useRef, useEffect, useState } from "react";
//This hook tracks keyboard input and maintains the state of pressed keys.
export default function useKeyboard() {
  const keysRef = useRef({});
  const [tick, setTick] = useState(0); //State to trigger re-renders

  useEffect(() => {
    const down = (e) => {
      const code = e.code.toLowerCase();
      if (e.repeat) return; // ignore auto-repeat
      keysRef.current[code] = true;
      setTick((t) => t + 1);
    };
    const up = (e) => {
      const code = e.code.toLowerCase();
      keysRef.current[code] = false;
      setTick((t) => t + 1);
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);

    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  return { keysRef, tick };
}
