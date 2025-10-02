import React from "react";

const Keybinds = () => {
  const keybinds = [
    { action: "Move", keys: ["W", "A", "S", "D", "Shift"] },
    { action: "Switch", keys: ["1", "2", "3"] },
    { action: "Pick up", keys: ["E"] },
    { action: "Shoot", keys: ["🖱 LMB"] },
    { action: "Menu", keys: ["Escape"] },
    { action: "Scoreboard", keys: ["Tab"] },
  ];

  return (
    <div style={styles.container}>
      {keybinds.map((kb, index) => (
        <div key={index} style={styles.item}>
          <span style={styles.action}>{kb.action}:</span>
          <div style={styles.keysContainer}>
            {kb.keys.map((key, i) => (
              <span key={i} style={styles.key}>
                {key}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

const styles = {
  container: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "16px",
    backgroundColor: "#1c1c1c",
    color: "#fff",
    padding: "8px 16px",
    borderRadius: "5px",
    fontFamily: "Arial, sans-serif",
    boxShadow: "0 0 15px rgba(0,0,0,0.5)",
    flexWrap: "wrap",
  },
  item: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  action: {
    fontWeight: "bold",
    fontSize: "0.9rem",
  },
  keysContainer: {
    display: "flex",
    gap: "4px",
  },
  key: {
    display: "inline-block",
    padding: "4px 8px",
    backgroundColor: "#333",
    borderRadius: "5px",
    border: "1px solid #555",
    boxShadow: "0 2px 0 #000",
    fontFamily: "monospace",
    fontWeight: "bold",
    fontSize: "0.8rem",
    cursor: "default",
    userSelect: "none",
  },
};

export default Keybinds;
