import { useEffect } from "react";
//This hook handles player movement based on keyboard input and updates the player's position and state accordingly.
export default function useMovement(
  keysRef,
  localPlayerRef,
  setLocalPlayer,
  { MAP_WIDTH, MAP_HEIGHT, PLAYER_SIZE, RUN_SPEED, WALK_SPEED },
  socket,
  roomId,
  isPaused
) {
  useEffect(() => {
    let raf;
    let lastEmitTime = 0;
    const EMIT_INTERVAL = 33;

    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

    const step = () => {
      if (isPaused) {
        raf = requestAnimationFrame(step);
        return;
      }

      const keys = keysRef.current;
      const shift = keys.shiftleft || keys.shiftright;
      const speed = shift ? RUN_SPEED : WALK_SPEED;

      const right = keys.keyd || keys.arrowright;
      const left = keys.keya || keys.arrowleft;
      const down = keys.keys || keys.arrowdown;
      const up = keys.keyw || keys.arrowup;

      let dx = (right ? 1 : 0) - (left ? 1 : 0);
      let dy = (down ? 1 : 0) - (up ? 1 : 0);

      const isMoving = dx || dy ? (shift ? 2 : 1) : 0;
      const me = localPlayerRef.current;
      if (!me) {
        raf = requestAnimationFrame(step);
        return;
      }

      let nx = me.x,
        ny = me.y;
      if (dx || dy) {
        const mag = Math.hypot(dx, dy);
        dx /= mag;
        dy /= mag;
        nx = clamp(me.x + dx * speed, 32, MAP_WIDTH - PLAYER_SIZE - 32);
        ny = clamp(me.y + dy * speed, 64, MAP_HEIGHT - PLAYER_SIZE - 32);
      }

      if (nx !== me.x || ny !== me.y || isMoving !== me.isMoving) {
        const updated = { ...me, x: nx, y: ny, isMoving };
        localPlayerRef.current = updated;
        setLocalPlayer(updated);

        const now = Date.now();
        if (now - lastEmitTime >= EMIT_INTERVAL) {
          socket.emit("player-update", {
            roomId,
            x: nx,
            y: ny,
            isMoving: isMoving,
          });
          lastEmitTime = now;
        }
      }

      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [isPaused]);
}
