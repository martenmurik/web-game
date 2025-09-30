import React, { useState, useEffect, useRef } from "react";

import { useGame } from "./GameContext";
import "./Player.css";
import playerHit from "/assets/player-hit.mp3";
import localPlayerHit from "/assets/local-player-hit.mp3";

const localPlayerHitSegments = {
  1: { start: 0.024, end: 0.741 },
  2: { start: 0.905, end: 1.845 },
  3: { start: 2.227, end: 2.695 },
  4: { start: 2.902, end: 3.267 },
};

const Player = ({
  player,
  isLocal,
  weapon,
  weaponAngle,
  isMoving,
  shootFrame,
  setShootFrame,
  playerSize,
}) => {
  const { socket } = useGame();
  const [frameIndex, setFrameIndex] = useState(0);
  const [feetFrameIndex, setFeetFrameIndex] = useState(0);
  const [spritesheets, setSpritesheets] = useState(null);
  const prevMyShots = useRef([]);
  const [flashTrigger, setFlashTrigger] = useState(0);

  const SPRITESHEET_PATHS = {
    feet: {
      idle: {
        json: "/sprites/Top_Down_Survivor/feet/idle/spritesheet.json",
        image: "/sprites/Top_Down_Survivor/feet/idle/spritesheet.png",
      },
      walk: {
        json: "/sprites/Top_Down_Survivor/feet/walk/spritesheet.json",
        image: "/sprites/Top_Down_Survivor/feet/walk/spritesheet.png",
      },
      run: {
        json: "/sprites/Top_Down_Survivor/feet/run/spritesheet.json",
        image: "/sprites/Top_Down_Survivor/feet/run/spritesheet.png",
      },
    },
    handgun: {
      idle: {
        json: "/sprites/Top_Down_Survivor/handgun/idle/spritesheet.json",
        image: "/sprites/Top_Down_Survivor/handgun/idle/spritesheet.png",
      },
      shoot: {
        json: "/sprites/Top_Down_Survivor/handgun/shoot/spritesheet.json",
        image: "/sprites/Top_Down_Survivor/handgun/shoot/spritesheet.png",
      },
    },
    shotgun: {
      idle: {
        json: "/sprites/Top_Down_Survivor/shotgun/idle/spritesheet.json",
        image: "/sprites/Top_Down_Survivor/shotgun/idle/spritesheet.png",
      },
      shoot: {
        json: "/sprites/Top_Down_Survivor/shotgun/shoot/spritesheet.json",
        image: "/sprites/Top_Down_Survivor/shotgun/shoot/spritesheet.png",
      },
    },
    rifle: {
      idle: {
        json: "/sprites/Top_Down_Survivor/rifle/idle/spritesheet.json",
        image: "/sprites/Top_Down_Survivor/rifle/idle/spritesheet.png",
      },
      shoot: {
        json: "/sprites/Top_Down_Survivor/rifle/shoot/spritesheet.json",
        image: "/sprites/Top_Down_Survivor/rifle/shoot/spritesheet.png",
      },
    },
  };

  useEffect(() => {
    if (player.health < 100) {
      if (isLocal) {
        // Define start/end times (seconds) for each segment in localPlayerHit
        const audioSegments = localPlayerHitSegments;

        const randomSegmentIndex = Math.floor(Math.random() * 4) + 1;
        const segment = audioSegments[randomSegmentIndex];

        const localPlayerHitAudio = new Audio(localPlayerHit);

        if (randomSegmentIndex === 4) {
          localPlayerHitAudio.volume = 1;
        } else {
          localPlayerHitAudio.volume = 0.6;
        }
        localPlayerHitAudio.currentTime = segment.start;

        const onTimeUpdate = () => {
          if (localPlayerHitAudio.currentTime >= segment.end) {
            localPlayerHitAudio.pause();
            localPlayerHitAudio.removeEventListener("timeupdate", onTimeUpdate);
          }
        };

        localPlayerHitAudio.addEventListener("timeupdate", onTimeUpdate);
        localPlayerHitAudio.play();
      } else {
        const playerHitAudio = new Audio(playerHit);
        playerHitAudio.volume = 0.6;
        playerHitAudio.play();
      }
    }
  }, [player.health]);

  useEffect(() => {
    const onUpdate = ({ projectiles }) => {
      if (!Array.isArray(projectiles)) {
        prevMyShots.current = [];
        return;
      }

      const myShots = projectiles.filter((p) => p.ownerId === player?.id);
      if (myShots.length > prevMyShots.current.length) {
        setFlashTrigger((prev) => prev + 1);
        setShootFrame(0);
      }
      prevMyShots.current = myShots;
    };

    socket.on("player-update", onUpdate);
    return () => {
      socket.off("player-update", onUpdate);
    };
  }, [socket, player?.id, setShootFrame]);

  const playerRef = useRef(null);
  // Whenever shootFrame changes, trigger a flash
  useEffect(() => {
    if (flashTrigger && playerRef.current) {
      const el = playerRef.current;
      el.classList.add("flash");
      const timeout = setTimeout(() => {
        el.classList.remove("flash");
      }, 80);
      return () => clearTimeout(timeout);
    }
  }, [flashTrigger]);

  useEffect(() => {
    let cancelled = false;
    async function loadAllSheets() {
      const out = {};
      for (const [cat, anims] of Object.entries(SPRITESHEET_PATHS)) {
        out[cat] = {};
        for (const [anim, { json, image }] of Object.entries(anims)) {
          const res = await fetch(json);
          const sheet = await res.json();
          out[cat][anim] = { sheet, image };
        }
      }
      if (!cancelled) setSpritesheets(out);
    }
    loadAllSheets();
    return () => {
      cancelled = true;
    };
  }, []);

  function getFrameData(sheet, frameName) {
    return sheet.frames[frameName]?.frame;
  }

  function getFeetSpriteFrame(isMoving, frameIdx) {
    let anim, prefix, idx, spritesheet;
    if (isMoving === 0) {
      anim = "idle";
      prefix = "survivor-idle";
      idx = 0;
    } else if (isMoving === 2) {
      anim = "run";
      prefix = "survivor-run";
      idx = frameIdx % 20;
    } else {
      anim = "walk";
      prefix = "survivor-walk";
      idx = frameIdx % 20;
    }
    spritesheet = spritesheets.feet[anim];
    const frameName = `${prefix}_${idx}.png`;
    const frame = getFrameData(spritesheet.sheet, frameName);
    return { image: spritesheet.image, frame };
  }

  function getPlayerSpriteFrame(player, isLocal, weapon, frameIdx, shootFrame) {
    let weaponType = weapon;
    if (!["pistol", "shotgun", "rifle"].includes(weaponType))
      weaponType = "pistol";
    let gun =
      weaponType === "pistol"
        ? "handgun"
        : weaponType === "shotgun"
        ? "shotgun"
        : "rifle";
    let useShootFrame = null;
    if (isLocal) {
      useShootFrame = shootFrame;
    } else if (
      player._shootFrame !== undefined &&
      player._shootFrame !== null
    ) {
      useShootFrame = player._shootFrame;
    }
    if (useShootFrame !== null && useShootFrame !== undefined) {
      let idx = Math.min(useShootFrame, 2);
      const spritesheet = spritesheets[gun].shoot;
      const frameName = `survivor-shoot_${gun}_${idx}.png`;
      const frame = getFrameData(spritesheet.sheet, frameName);
      return { image: spritesheet.image, frame };
    }
    let idx = frameIdx % 20;
    const spritesheet = spritesheets[gun].idle;
    const frameName = `survivor-idle_${gun}_${idx}.png`;
    const frame = getFrameData(spritesheet.sheet, frameName);
    return { image: spritesheet.image, frame };
  }

  useEffect(() => {
    let running = true;
    function animate() {
      setFrameIndex((prev) => (prev + 1) % 20);
      setFeetFrameIndex((prev) => (prev + 2) % 20);
      if (running) setTimeout(animate, 1000 / 12);
    }
    animate();
    return () => {
      running = false;
    };
  }, []);

  useEffect(() => {
    if (!shootFrame && shootFrame !== 0) return;
    if (shootFrame < 2) {
      const timeout = setTimeout(
        () => setShootFrame(shootFrame + 1),
        1000 / 24
      );
      return () => clearTimeout(timeout);
    } else {
      const timeout = setTimeout(() => setShootFrame(null), 1000 / 24);
      return () => clearTimeout(timeout);
    }
  }, [shootFrame]);

  useEffect(() => {
    function handleRemoteShoot({ id }) {
      if (id === player.id) {
        setShootFrame(0);
      }
    }

    socket.on("player-update", (payload) => {
      // server will send back { players, projectiles, … }
      // find if this payload contains a projectile from this player
      if (payload.projectile && payload.projectile.fromPlayerId === player.id) {
        setShootFrame(0);
      }
    });

    return () => {
      socket.off("player-shoot", handleRemoteShoot);
    };
  }, [socket, player.id]);

  if (!spritesheets || player.isDead) {
    return null;
  }

  const feetFrameInfo = getFeetSpriteFrame(isMoving, feetFrameIndex);
  const playerFrameInfo = getPlayerSpriteFrame(
    player,
    isLocal,
    isLocal ? weapon : player.weapon || "pistol",
    frameIndex,
    isLocal ? shootFrame : player._shootFrame
  );

  const SPRITE_TARGET_HEIGHT = 38;

  function getScale(frame) {
    if (!frame) return 1;
    return SPRITE_TARGET_HEIGHT / frame.h;
  }
  const feetScale = getScale(feetFrameInfo.frame);
  const playerScale = getScale(playerFrameInfo.frame);

  return (
    <div
      ref={playerRef}
      key={player.id}
      className="player"
      style={{
        position: "absolute",
        left: player.position.x,
        top: player.position.y,
        width: playerSize,
        height: playerSize,
        zIndex: 2,
        pointerEvents: "none",
        userSelect: "none",
      }}
    >
      {feetFrameInfo.frame && (
        <div
          style={{
            width: feetFrameInfo.frame.w,
            height: feetFrameInfo.frame.h,
            backgroundImage: `url(${feetFrameInfo.image})`,
            backgroundPosition: `-${feetFrameInfo.frame.x}px -${feetFrameInfo.frame.y}px`,
            backgroundRepeat: "no-repeat",
            position: "absolute",
            left: "50%",
            top: "50%",
            zIndex: 1,
            pointerEvents: "none",
            userSelect: "none",
            transform: `translate(-50%, -50%) scale(${feetScale}) rotate(${
              weaponAngle || 0
            }rad)`,
            transformOrigin: "center center",
          }}
        />
      )}
      {playerFrameInfo.frame && (
        <div
          style={{
            width: playerFrameInfo.frame.w,
            height: playerFrameInfo.frame.h,
            backgroundImage: `url(${playerFrameInfo.image})`,
            backgroundPosition: `-${playerFrameInfo.frame.x}px -${playerFrameInfo.frame.y}px`,
            backgroundRepeat: "no-repeat",
            position: "absolute",
            left: "50%",
            top: "50%",
            zIndex: 2,
            pointerEvents: "none",
            userSelect: "none",
            transform: `translate(-50%, -50%) scale(${playerScale}) rotate(${
              weaponAngle || 0
            }rad)`,
            transformOrigin: "center center",
          }}
        />
      )}
      <div className="player-name">{player.name}</div>
      <div className="health-bar">
        <div className="health-fill" style={{ width: `${player.health}%` }} />
      </div>
    </div>
  );
};

export default Player;
