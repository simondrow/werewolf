import { useState } from 'react';
import './App.css';
import GamePage from './pages/GamePage';
import RoleSetup, { Player } from './pages/RoleSetup';

function App() {
  const [page, setPage] = useState<'setup' | 'game'>('setup');
  const [players, setPlayers] = useState<Player[] | undefined>(undefined);

  return (
    <div className="App">
      {page === 'setup' ? (
        <RoleSetup onStart={(p: Player[]) => { setPlayers(p); setPage('game'); }} />
      ) : (
        <GamePage players={players} />
      )}
    </div>
  );
}

export default App;
