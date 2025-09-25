import React, { useEffect, useRef, useState } from "react";
import { useGame } from "./GameContext";
import "./Shop.css";
import equip from "/assets/equip.mp3?url";
import buy from "/assets/purchase.mp3?url";

const equipAudio = new Audio(equip);
const buyAudio = new Audio(buy);

const weapons = [
  { name: "pistol", price: 0, image: "/assets/pistol.png" },
  { name: "shotgun", price: 150, image: "/assets/shotgun.png" },
  { name: "rifle", price: 300, image: "/assets/rifle.png" },
];

export default function Shop({ money, currentWeapon, setMoney, onEquip }) {
  const { socket, roomId } = useGame();
  const [ownedWeapons, setOwnedWeapons] = useState(["pistol"]);

  const handleBuy = (weapon) => {
    if (ownedWeapons.includes(weapon.name) || money < weapon.price) return;
    setMoney((m) => m - weapon.price);
    setOwnedWeapons((own) => [...own, weapon.name]);
    onEquip(weapon.name);
    const clone = buyAudio.cloneNode();
    clone.play().catch(() => {});
    socket.emit("player-update", { roomId, weapon: weapon.name });
  };

  const handleEquip = (weapon) => {
    if (!ownedWeapons.includes(weapon.name)) return;
    onEquip(weapon.name);
    const clone = equipAudio.cloneNode();
    clone.play().catch(() => {});
    socket.emit("player-update", { roomId, weapon: weapon.name });
  };

  // Listen for number key presses
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === "Digit1") {
        handleEquip(weapons[0]);
      }
      if (e.code === "Digit2") {
        handleBuy(weapons[1]);
        handleEquip(weapons[1]);
      }
      if (e.code === "Digit3") {
        handleBuy(weapons[2]);
        handleEquip(weapons[2]);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [money, ownedWeapons]);

  return (
    <div className="shop">
      {weapons.map((weapon, i) => {
        const isEquipped = currentWeapon === weapon.name;
        const isOwned = ownedWeapons.includes(weapon.name);
        const canBuy = !isOwned && money >= weapon.price;

        return (
          <div
            key={weapon.name}
            className={`item ${isEquipped ? "equipped" : ""}`}
            onClick={() => {
              if (isOwned) handleEquip(weapon);
              else if (canBuy) handleBuy(weapon);
            }}
            title={
              isEquipped
                ? "Equipped"
                : isOwned
                ? "Click to equip"
                : canBuy
                ? `Buy for ${weapon.price}`
                : `Need ${weapon.price}`
            }
          >
            <img src={weapon.image} alt={weapon.name} />
            <span className="key-hint">{i + 1}</span>
            <span className="price-tag">
              {isOwned ? "✓" : `💰${weapon.price}`}
            </span>
          </div>
        );
      })}
      <div className="money">💰 {money}</div>
    </div>
  );
}
