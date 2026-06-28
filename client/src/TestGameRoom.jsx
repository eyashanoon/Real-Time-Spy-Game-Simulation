import React from 'react';

function TestGameRoom() {
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'green',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 99999
    }}>
      <div style={{
        backgroundColor: 'white',
        color: 'black',
        padding: '40px',
        borderRadius: '20px',
        textAlign: 'center',
        fontSize: '30px'
      }}>
        ✅ TEST GAME ROOM
        <div style={{ fontSize: '18px', marginTop: '20px' }}>
          If you can see this, React is working!
        </div>
      </div>
    </div>
  );
}

export default TestGameRoom;