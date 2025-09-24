import React from "react";
import chestImage from "/assets/chest.png";

function Chest({ chestLocations }) {
  if (!Array.isArray(chestLocations)) {
    console.error("chestLocations is not an array:", chestLocations);
    return null;
  }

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
