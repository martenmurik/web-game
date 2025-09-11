import React from "react";
import { useGame } from "./GameContext";

const weapons = [
  { name: "pistol", price: 0, image: "/assets/pistol.png" },
  { name: "shotgun", price: 150, image: "/assets/shotgun.png" },
  { name: "rifle", price: 300, image: "/assets/rifle.png" },
];

export default function Shop({ money, currentWeapon, setMoney }) {
  const { socket, roomId } = useGame();
  const handleBuy = (weapon) => {
    if (money < weapon.price) return;

    setMoney((prev) => prev - weapon.price);

    socket.emit("player-update", {
      roomId,
      weapon: weapon.name,
    });
  };

  return (
    <div className="shop">
      <h2>Shop</h2>
      <div className="money">💰 {money}</div>
      <div className="items">
        {weapons.map((weapon) => {
          const isEquipped = currentWeapon === weapon.name;
          const isBuyable = weapon.name !== "pistol" && money >= weapon.price;

          return (
            <div key={weapon.name} className="item">
              <img src={weapon.image} alt={weapon.name} />
              <h3>{weapon.name}</h3>
              {isEquipped ? (
                <button disabled>Equipped</button>
              ) : (
                <button disabled={!isBuyable} onClick={() => handleBuy(weapon)}>
                  Buy for {weapon.price}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
