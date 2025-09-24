//This hook handles weapon firing logic, including rate-limiting and shotgun spread.
import { useEffect, useRef, useCallback } from "react";

const PLAYER_SIZE = 32; // or import from your constants
const SHOTGUN_PELLETS = 5;

export default function useWeaponShooting({
  gameAreaRef,
  localPlayerRef,
  weaponFireRates,
  socket,
  roomId,
  mousePosRef,
  isPaused,
  setLocalPlayer, // Add this parameter
}) {
  const lastTimeFired = useRef(0);
  const timeoutRef = useRef(null);
  const lastAngleUpdateTime = useRef(0);

  // Calculate weapon angle based on mouse position
  useEffect(() => {
    let animationFrameId;

    const updateAngle = () => {
      const now = Date.now();
      if (now - lastAngleUpdateTime.current < 16.67) {
        animationFrameId = requestAnimationFrame(updateAngle);
        return; // Exit early if we updated too recently
      }

      const me = localPlayerRef.current;
      if (!me || me.isDead) {
        animationFrameId = requestAnimationFrame(updateAngle);
        return;
      }

      const cx = me.x + PLAYER_SIZE / 2;
      const cy = me.y + PLAYER_SIZE / 2;
      const angle = Math.atan2(
        mousePosRef.current.y - cy,
        mousePosRef.current.x - cx
      );

      if (localPlayerRef.current.weaponAngle !== angle) {
        // 1. Update the local state immediately for a responsive feel.
        setLocalPlayer((prev) => ({ ...prev, weaponAngle: angle }));

        // 2. Emit the new angle to the server so other players can see it.
        socket.emit("player-update", {
          roomId,
          weaponAngle: angle,
        });

        lastAngleUpdateTime.current = now;
      }

      animationFrameId = requestAnimationFrame(updateAngle);
    };

    animationFrameId = requestAnimationFrame(updateAngle);

    return () => cancelAnimationFrame(animationFrameId);
  }, [localPlayerRef, mousePosRef, setLocalPlayer, socket, roomId]);

  // Build & emit the projectile(s)
  const fireProjectile = useCallback(() => {
    const me = localPlayerRef.current;
    if (!me) return;

    const projectiles = [];
    const startX = me.x + PLAYER_SIZE / 2;
    const startY = me.y + PLAYER_SIZE / 2;
    const dx = mousePosRef.current.x - startX;
    const dy = mousePosRef.current.y - startY;
    const len = Math.hypot(dx, dy) || 1;

    function randNormal() {
      const u1 = Math.random(),
        u2 = Math.random();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }

    if (me.weapon === "shotgun") {
      const baseAngle = Math.atan2(dy, dx);
      const coneStdDev = Math.PI / 24;
      for (let i = 0; i < SHOTGUN_PELLETS; i++) {
        const offset = randNormal() * coneStdDev;
        const angle = baseAngle + offset;
        projectiles.push({
          from: { x: startX, y: startY },
          dir: { x: Math.cos(angle), y: Math.sin(angle) },
        });
      }
    } else {
      projectiles.push({
        from: { x: startX, y: startY },
        dir: { x: dx / len, y: dy / len },
      });
    }

    socket.emit("player-update", {
      roomId,
      projectiles,
    });
  }, [localPlayerRef, mousePosRef, socket, roomId]);

  // Rate-limit and fire
  const tryFire = useCallback(() => {
    const now = Date.now();
    const weapon = localPlayerRef.current?.weapon;
    const delay = weaponFireRates[weapon] ?? weaponFireRates.pistol;

    if (now - lastTimeFired.current < delay) return false;
    lastTimeFired.current = now;
    fireProjectile();
    return true;
  }, [localPlayerRef, weaponFireRates, fireProjectile]);

  // Mouse down/up for continuous fire
  useEffect(() => {
    let firing = false;

    const onDown = (e) => {
      if (isPaused || e.button !== 0) return;
      if (!gameAreaRef.current?.contains(e.target)) return;
      firing = true;
      tryFire();
      loopFire();
    };
    const onUp = (e) => {
      if (e.button !== 0) return;
      firing = false;
      clearTimeout(timeoutRef.current);
    };

    const loopFire = () => {
      const now = Date.now();
      const weapon = localPlayerRef.current?.weapon;
      const delay = weaponFireRates[weapon] ?? weaponFireRates.pistol;
      const since = now - lastTimeFired.current;
      const wait = Math.max(0, delay - since);

      timeoutRef.current = setTimeout(() => {
        if (firing && tryFire()) {
          loopFire();
        }
      }, wait);
    };

    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      clearTimeout(timeoutRef.current);
    };
  }, [gameAreaRef, localPlayerRef, weaponFireRates, tryFire, isPaused]);
}
