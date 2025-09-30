import React, { useEffect, useRef } from "react";
import chestImage from "/assets/chest.png";
import spawnSoundFile from "/assets/chest-spawn.mp3";
import openSoundFile from "/assets/chest-open.mp3";

function Chest({ chestLocations }) {
  const prevStates = useRef([]);

  if (!Array.isArray(chestLocations)) {
    console.error("chestLocations is not an array:", chestLocations);
    return null;
  }

  useEffect(() => {
    chestLocations.forEach((chest, index) => {
      const prevState = prevStates.current[index];

      // Spawn sound: chest just appeared
      if (prevState === undefined) {
        const spawnAudio = new Audio(spawnSoundFile);
        spawnAudio.volume = 0.6;
        spawnAudio.play();
      }

      // State change: 0 -> 1
      if (prevState === 0 && chest.state === 1) {
        const openAudio = new Audio(openSoundFile);
        openAudio.volume = 0.3;
        openAudio.play();
      }

      // Save current state
      prevStates.current[index] = chest.state;
    });

    // Remove extra previous states if chests were removed
    prevStates.current = prevStates.current.slice(0, chestLocations.length);
  }, [chestLocations]);

  return (
    <>
      {chestLocations.map((chest, index) => {
        const { x, y, state } = chest;
        const backgroundPosition = state === 0 ? "0px 0px" : "-32px 0px";

        return (
          <div
            key={index}
            className="chest"
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: "32px",
              height: "32px",
              backgroundImage: `url(${chestImage})`,
              backgroundPosition,
              backgroundRepeat: "no-repeat",
            }}
          />
        );
      })}
    </>
  );
}

export default Chest;
