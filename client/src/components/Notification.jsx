import React, { useState, useEffect } from 'react';

const notificationStyle = {
    position: 'absolute',
    top: '20px',
    left: '50%',
    transform: 'translateX(-50%)',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    color: 'white',
    padding: '10px 20px',
    borderRadius: '5px',
    zIndex: 101,
    fontSize: '18px',
    transition: 'opacity 0.5s ease-in-out',
};

function Notification({ message }) {
    const [visible, setVisible] = useState(false);
    const [currentMessage, setCurrentMessage] = useState('');

    useEffect(() => {
        if (message) {
            setCurrentMessage(message);
            setVisible(true);
            const timer = setTimeout(() => {
                setVisible(false);
            }, 3000); // Message disappears after 3 seconds
            return () => clearTimeout(timer);
        }
    }, [message]);

    return (
        <div style={{ ...notificationStyle, opacity: visible ? 1 : 0 }}>
            {currentMessage}
        </div>
    );
}

export default Notification;