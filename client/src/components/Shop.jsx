import React, { useEffect, useRef, useState } from "react";
import { useGame } from "./GameContext";
import "./Shop.css";

const weapons = [
  { name: "pistol", price: 0, image: "/assets/pistol.png" },
  { name: "shotgun", price: 150, image: "/assets/shotgun.png" },
  { name: "rifle", price: 300, image: "/assets/rifle.png" },
];

export default function Shop({
  money,
  currentWeapon,
  setMoney,
  onEquip,
  keysRef,
}) {
  const { socket, roomId } = useGame();
  const previousKeysRef = useRef({});
  const [ownedWeapons, setOwnedWeapons] = useState(["pistol"]);

  const handleBuy = (weapon) => {
    if (ownedWeapons.includes(weapon.name) || money < weapon.price) return;
    setMoney((m) => m - weapon.price);
    setOwnedWeapons((own) => [...own, weapon.name]);
    onEquip(weapon.name);
    socket.emit("player-update", { roomId, weapon: weapon.name });
  };

  const handleEquip = (weapon) => {
    if (!ownedWeapons.includes(weapon.name)) return;
    onEquip(weapon.name);
    socket.emit("player-update", { roomId, weapon: weapon.name });
  };

  useEffect(() => {
    const checkKeyPress = () => {
      const curr = keysRef.current;
      const prev = previousKeysRef.current;

      if (curr.digit1 && !prev.digit1) handleEquip(weapons[0]);
      if (curr.digit2 && !prev.digit2)
        handleBuy(weapons[1]), handleEquip(weapons[1]);
      if (curr.digit3 && !prev.digit3)
        handleBuy(weapons[2]), handleEquip(weapons[2]);

      previousKeysRef.current = { ...curr };
    };

    const id = setInterval(checkKeyPress, 16);
    return () => clearInterval(id);
  }, [keysRef, handleEquip]);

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
