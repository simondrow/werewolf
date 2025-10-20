import { Button, Card, Divider, Input, Space, Typography, message } from "antd";
import React, { useMemo, useState } from "react";
import { initializePlayers } from "../utils/api";

const { Title, Text } = Typography;

type RoleKey = "seer" | "witch" | "hunter" | "villager" | "werewolf";

export type Player = {
  id: number;
  name: string;
  isHuman: boolean;
  role?: string;
};

const ROLE_LABELS: Record<RoleKey, string> = {
  seer: "预言家",
  witch: "女巫",
  hunter: "猎人",
  villager: "平民",
  werewolf: "狼人",
};

const MAX_COUNTS: Record<RoleKey, number> = {
  seer: 1,
  witch: 1,
  hunter: 1,
  villager: 5, // Maximum 5 villagers
  werewolf: 4, // Maximum 4 werewolves
};

const DEFAULT_COUNTS: Record<RoleKey, number> = {
  seer: 1,
  witch: 1,
  hunter: 1,
  villager: 3, // Default 3 villagers
  werewolf: 2, // Default 2 werewolves
};

const NPC_NAMES = [
  "诺诺",
  "小竹",
  "糖宝",
  "美美",
  "禾禾",
  "桃子",
  "丫丫",
  "云朵",
  "米果",
  "小鹿",
  "黑灯",
  "苗苗",
  "朵朵",
  "芒果",
  "禾乐",
  "桔子",
  "星宝",
  "小麦",
  "程程",
  "乐乐",
];

function shuffle<T>(arr: T[]) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Props = {
  onStart: (players: Player[]) => void;
};

export default function RoleSetup({ onStart }: Props) {
  const [counts, setCounts] = useState<Record<RoleKey, number>>(DEFAULT_COUNTS);
  const total = useMemo<number>(
    () =>
      Object.values(counts)
        .map((v) => Number(v))
        .reduce((s, v) => s + v, 0),
    [counts]
  );

  const [humanCount, setHumanCount] = useState<number>(0);
  const [humanNames, setHumanNames] = useState<string[]>([]);

  const [players, setPlayers] = useState<Player[] | null>(null);
  const [assigned, setAssigned] = useState<boolean>(false);
  const [visibleRoles, setVisibleRoles] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [aiModel, setAiModel] = useState<string>("deepseek-v3");

  function updateCount(key: RoleKey, value: number) {
    setCounts((prev: Record<RoleKey, number>) => ({
      ...prev,
      [key]: Math.max(0, Math.floor(value)),
    }));
  }

  function ensureHumanNames(n: number) {
    setHumanNames((prev: string[]) => {
      const next = prev.slice(0, n);
      while (next.length < n) next.push("");
      return next;
    });
  }

  function handleHumanCountChange(n: number) {
    const v = Math.max(0, Math.min(total, Math.floor(n)));
    setHumanCount(v);
    ensureHumanNames(v);
  }

  function generatePlayers() {
    // create human players first
    const humanPlayers: Player[] = [];
    for (let i = 0; i < humanCount; i++) {
      humanPlayers.push({
        id: i + 1,
        name: humanNames[i] || `真人${i + 1}`,
        isHuman: true,
      });
    }
    const npcCount = total - humanCount;
    const usedNames = shuffle(NPC_NAMES).slice(0, npcCount);
    const npcPlayers: Player[] = [];
    for (let i = 0; i < npcCount; i++) {
      npcPlayers.push({
        id: humanCount + i + 1,
        name: usedNames[i] || `NPC${i + 1}`,
        isHuman: false,
      });
    }
    setPlayers([...humanPlayers, ...npcPlayers]);
    setAssigned(false);
    setVisibleRoles(new Set());
  }

  function randomAssignRoles() {
    if (!players) return;
    // build roles array based on counts
    const roles: RoleKey[] = [];
    (Object.keys(counts) as RoleKey[]).forEach((k: RoleKey) => {
      for (let i = 0; i < counts[k]; i++) roles.push(k); // Use RoleKey directly instead of ROLE_LABELS[k]
    });
    if (roles.length !== players.length) {
      alert(
        `角色总数 (${roles.length}) 与玩家数 (${players.length}) 不匹配，请调整角色或玩家数量`
      );
      return;
    }
    const shuffledRoles = shuffle(roles);
    const next: Player[] = players.map((p: Player, idx: number) => ({
      ...p,
      role: shuffledRoles[idx],
    }));
    setPlayers(next);
    setAssigned(true);
    // hide all roles by default after assignment
    setVisibleRoles(new Set());
  }

  async function handleInitializePlayers() {
    if (!players) {
      return message.warning("请先生成玩家列表");
    }

    const data = {
      age: 10,
      players: players.map((p) => ({
        id: p.id,
        name: p.name,
        role: p.role || "unknown",
        npc: !p.isHuman,
      })),
      AIModel: aiModel,
    };

    setLoading(true);
    try {
      const result = await initializePlayers(data);
      message.success(result.msg);
      onStart(players);
    } catch (error: any) {
      message.error(`初始化玩家失败：${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ padding: 16 }}>
      <Card>
        <Title level={4}>角色勾选与玩家生成</Title>

        <Divider />

        <div style={{ marginBottom: 12 }}>
          <Text strong>角色数量（可编辑）</Text>
          <Space wrap style={{ marginTop: 8 }}>
            {(Object.keys(ROLE_LABELS) as RoleKey[]).map((k) => (
              <Card size="small" key={k} style={{ minWidth: 160 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>{ROLE_LABELS[k]}</div>
                  <select
                    value={counts[k]}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                      updateCount(k, Number(e.target.value))
                    }
                    style={{ width: 88 }}
                  >
                    {Array.from({ length: MAX_COUNTS[k] + 1 }, (_, i) => (
                      <option key={i} value={i}>
                        {i}
                      </option>
                    ))}
                  </select>
                </div>
              </Card>
            ))}
          </Space>
          <div
            style={{
              marginTop: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            总人数: <strong>{total}</strong>
            <div style={{ marginLeft: 16 }}>
              <select
                style={{ marginLeft: 8, padding: "4px 8px" }}
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
              >
                <option value="deepseek-v3">deepseek-v3</option>
                <option value="deepseek-v3.1">deepseek-v3.1</option>
                <option value="x-ai/grok-4-fast:free">x-ai-grok</option>
                <option value="qwen3-max">"qwen3-max"</option>
                <option value="qwen-plus">"qwen-plus"</option>
              </select>
            </div>
          </div>
        </div>

        <Divider />

        <div style={{ marginBottom: 12 }}>
          <Text strong>真人玩家设置: {humanCount}人</Text>
          <Space style={{ marginTop: 8, marginLeft: 8 }}>
            <Button
              onClick={() => {
                handleHumanCountChange(Math.min(total, humanCount + 1));
              }}
            >
              添加真人
            </Button>
            <Button
              onClick={() => {
                handleHumanCountChange(Math.max(0, humanCount - 1));
              }}
            >
              减少真人
            </Button>
          </Space>

          {humanCount > 0 && (
            <div style={{ marginTop: 12 }}>
              <Text>输入真人姓名（可留空，系统会使用默认名称）</Text>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                  gap: 8,
                  marginTop: 8,
                }}
              >
                {Array.from({ length: humanCount }).map((_, i) => (
                  <Input
                    key={i}
                    placeholder={`真人 ${i + 1} 名称`}
                    value={humanNames[i] ?? ""}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                      const next = humanNames.slice();
                      next[i] = e.target.value;
                      setHumanNames(next);
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <Divider />

        <Space style={{ marginBottom: 12 }}>
          <Button type="default" size="large" onClick={generatePlayers}>
            生成玩家
          </Button>
          <Button
            type="default"
            size="large"
            disabled={!players}
            onClick={randomAssignRoles}
          >
            分配角色
          </Button>
          <Button
            type="primary"
            size="large"
            loading={loading}
            onClick={handleInitializePlayers}
          >
            开始
          </Button>
        </Space>

        <Divider />

        <div>
          <Text strong>
            玩家列表 {players ? `（已生成 ${players.length} 人）` : ""}
          </Text>
          {players ? (
            <div
              style={{
                display: "grid",
                gap: 12,
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                marginTop: 12,
              }}
            >
              {players.map((p) => {
                const isVisible = visibleRoles.has(p.id);
                return (
                  <Card size="small" key={p.id} style={{ borderRadius: 10 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div style={{ fontSize: 16, fontWeight: 600 }}>
                        {p.id}. {p.name}
                      </div>
                      <div style={{ fontSize: 12, color: "#666" }}>
                        {p.isHuman ? "真人" : "NPC"}
                      </div>
                    </div>

                    <Button
                      block
                      size="large"
                      style={{ marginTop: 12 }}
                      onClick={() =>
                        setVisibleRoles((prev) => {
                          const next = new Set(prev);
                          if (next.has(p.id)) next.delete(p.id);
                          else next.add(p.id);
                          return next;
                        })
                      }
                    >
                      {assigned
                        ? isVisible
                          ? p.role ?? "—"
                          : "点击显示角色"
                        : p.role ?? "未分配"}
                    </Button>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div style={{ marginTop: 12 }}>
              尚未生成玩家，点击上方「生成玩家列表」以生成真人与NPC
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
