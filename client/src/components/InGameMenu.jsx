import React from 'react';

const menuStyle = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  backgroundColor: 'rgba(0, 0, 0, 0.8)',
  padding: '30px',
  borderRadius: '10px',
  color: 'white',
  zIndex: 100,
  display: 'flex',
  flexDirection: 'column',
  gap: '15px',
  border: '1px solid #555',
};

const buttonStyle = {
    padding: '10px 20px',
    cursor: 'pointer',
    backgroundColor: '#333',
    border: '1px solid #666',
    color: 'white',
    borderRadius: '5px',
    fontSize: '16px'
}

function InGameMenu({ isPaused, onResume, onPause, onQuit }) {
  return (
    <div style={menuStyle}>
      <h2 style={{marginTop: 0, textAlign: 'center'}}>Menu</h2>
      {isPaused ? (
        <button style={buttonStyle} onClick={onResume}>Resume</button>
      ) : (
        <button style={buttonStyle} onClick={onPause}>Pause</button>
      )}
      <button style={buttonStyle} onClick={onQuit}>Quit Game</button>
    </div>
  );
}

export default InGameMenu;