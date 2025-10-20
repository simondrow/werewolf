import React, { useState, useEffect } from "react";
import './App.css';
import GamePage from './pages/GamePage';
import RoleSetup, { Player } from './pages/RoleSetup';

function App() {
  const [page, setPage] = useState<"setup" | "game">("setup");
  const [players, setPlayers] = useState<Player[] | undefined>(undefined);

  useEffect(() => {
    // 定义拦截逻辑 (全局激活)
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };

    // 挂载时：添加监听器
    window.addEventListener("beforeunload", handleBeforeUnload);

    // 卸载时：移除监听器 (防止内存泄漏)
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []); // 依赖项数组为空 []，表示监听器在组件生命周期内只安装一次，实现全局拦截。

  return (
    <div className="App">
      {page === "setup" ? (
        <RoleSetup
          onStart={(p: Player[]) => {
            setPlayers(p);
            setPage("game");
          }}
        />
      ) : (
        <GamePage players={players} />
      )}
    </div>
  );
}

export default App;
