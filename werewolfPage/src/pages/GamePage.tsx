import {
  Button,
  Card,
  Divider,
  Input,
  List,
  Space,
  Tag,
  Typography,
  message,
} from "antd";
import { useEffect, useState } from "react";
import { endRound, getAction, getNpcVote, getSpeech } from "../utils/api";
import { Player } from "./RoleSetup";

const { Title, Text } = Typography;

type Props = {
  players?: Player[];
};

export default function GamePage({ players = [] }: Props) {
  const [playerStates, setPlayerStates] = useState<
    {
      id: number;
      name: string;
      alive: boolean;
      isHuman: boolean;
      role?: string;
      showRole?: boolean;
    }[]
  >([]);
  const [opId, setOpId] = useState<number | null>(null);
  const [poisonId, setPoisonId] = useState<number | null>(null);
  const [activeAction, setActiveAction] = useState<string | null>(null);

  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const [speechText, setSpeechText] = useState<Record<number, string>>({});
  const [speechLog, setSpeechLog] = useState<string[]>([]);
  const [voteResult, setVoteResult] = useState<Record<number, number>>({});

  const [currentNpcIndex, setCurrentNpcIndex] = useState(0);

  useEffect(() => {
    setPlayerStates(
      players.map((p) => ({
        id: p.id,
        name: p.name,
        alive: true,
        isHuman: p.isHuman,
        role: p.role,
      }))
    );
  }, [players]);

  // columns removed: using compact card layout instead of table

  async function handleWerewolfAction() {
    try {
      if (hasHumanWerewolf() && !hasOpId()) {
        message.warning("有狼人玩家但未输入目标玩家编号，由NPC决定杀人");
      }

      const params = hasOpId() ? { killId: opId } : undefined;
      const res = await getAction("werewolf", params);

      console.log("res.aliveIds = ", res.aliveIds);
      const aliveIdArray = res.aliveIds.map(Number);
      setPlayerStates((prev) =>
        prev.map((p) => {
          return aliveIdArray.includes(p.id) ? p : { ...p, alive: false };
        })
      );
      message.success(res.msg);
      setOpId(null);
    } catch (error: any) {
      message.error(`狼人行动失败：${error.message}`);
    }
  }

  async function handleSeerAction() {
    try {
      if (hasHumanSeer() && !hasOpId()) {
        message.warning("有预言家玩家但未输入目标玩家编号，动作无效！");
        return;
      }

      const params = hasOpId() ? { verifiedId: opId } : undefined;
      const res = await getAction("seer", params);
      message.success(res.msg);
      setOpId(null);
    } catch (error: any) {
      message.error(`预言家行动失败：${error.message}`);
    }
  }

  function hasOpId() {
    return opId !== null && opId !== undefined && opId !== 0;
  }

  function hasPoisonId() {
    return poisonId !== null && poisonId !== undefined && poisonId !== 0;
  }

  async function handleWitchAction() {
    try {
      if (hasHumanWitch() && (!hasOpId() || !hasPoisonId())) {
        message.warning("有女巫玩家但未输入目标玩家编号，动作无效！");
        return;
      }

      const params = hasOpId()
        ? { saveId: opId }
        : hasPoisonId()
        ? { poisonId: poisonId }
        : undefined;
      const res = await getAction("witch", params);

      const aliveIdArray = res.aliveIds.map(Number);
      setPlayerStates((prev) =>
        prev.map((p) => {
          return aliveIdArray.includes(p.id)
            ? { ...p, alive: true }
            : { ...p, alive: false };
        })
      );

      message.success(res.msg);
      setOpId(null);
      setPoisonId(null);
    } catch (error: any) {
      message.error(`女巫行动失败：${error.message}`);
    }
  }

  async function handleNpcSpeech() {
    try {
      const npcPlayers = playerStates.filter(
        (player) => !player.isHuman && player.alive
      );
      if (npcPlayers.length === 0) {
        message.warning("没有存活的NPC可以发言");
        return;
      }

      const npc = npcPlayers[currentNpcIndex % npcPlayers.length];
      console.log(`${npc.id}号NPC发言`);
      const res = await getSpeech(npc.id);

      const npcWords = `${npc.id}号${npc.name}说: ${res.speech}`;
      setSpeechLog((prev) => [...prev, npcWords]);
      setCurrentNpcIndex((prevIndex) => prevIndex + 1);
      message.success(`${npc.id}号${npc.name}发言完成`);
    } catch (error: any) {
      message.error(`NPC发言失败：${error.message}`);
    }
  }

  async function submitSpeech(id: number, text: string) {
    try {
      if (id === 0 || text.trim() === "") {
        message.warning(`发言id为${id}text为${text}，动作无效！`);
        return;
      }

      const res = await getSpeech(id, text);
      message.success(res.msg);
    } catch (error: any) {
      message.error(`${id}号玩家发言失败：${error.message}`);
    }
    setSpeechText((prev) => ({ ...prev, [id]: "" }));
    setSpeechLog((prev) => [...prev, `${id}号玩家：${text}`]);
  }

  async function handleNpcVote() {
    try {
      const res = await getNpcVote();

      if (res.voteCounts) {
        setVoteResult(res.voteCounts);
        message.success("NPC投票数据已更新");
      } else {
        message.warning("未收到有效的投票数据");
      }
    } catch (error: any) {
      message.error(`NPC投票失败：${error.message}`);
    }
  }

  async function endRoundWithLastWords() {
    try {
      let killId: number | null = null;
      if (hasOpId()) {
        killId = opId;
      } else if (hasPoisonId()) {
        killId = poisonId;
      }
      if (killId === null) {
        message.warning("结束回合但未输入目标玩家编号，动作无效！");
        return;
      }

      await endRound(killId ?? 0);
      if (hasOpId()) {
        setPlayerStates((prev) =>
          prev.map((p) => (p.id === killId ? { ...p, alive: false } : p))
        );
      }

      setOpId(null);
      setPoisonId(null);
      setSpeakingId(null);
      setVoteResult({});
      setSpeechLog([]);
      setCurrentNpcIndex(0);
      message.success("本轮结束，开始下一轮游戏！！");

      // Check victory conditions
      const werewolvesAlive = playerStates.filter(
        (player) => player.role === "werewolf" && player.alive
      );
      const nonWerewolvesAlive = playerStates.filter(
        (player) => player.role !== "werewolf" && player.alive
      );

      if (werewolvesAlive.length === 0) {
        message.success("好人胜利！");
      } else if (nonWerewolvesAlive.length <= 1) {
        message.success("狼人胜利！");
      }
    } catch (error: any) {
      message.error(`NPC投票失败：${error.message}`);
    }
  }

  // 检查真人玩家中是否存在特定角色的辅助方法
  const hasHumanPlayerWithRole = (role: string): boolean => {
    return playerStates.some(
      (player) => player.isHuman && player.alive && player.role === role
    );
  };

  const getPlayerNameById = (id: number): string => {
    const player = playerStates.find((p) => p.id === id);
    return player ? player.name : `未知玩家(${id})`;
  };

  // 检查真人玩家中是否存在狼人
  const hasHumanWerewolf = (): boolean => {
    return hasHumanPlayerWithRole("狼人");
  };

  // 检查真人玩家中是否存在预言家
  const hasHumanSeer = (): boolean => {
    return hasHumanPlayerWithRole("预言家");
  };

  // 检查真人玩家中是否存在女巫
  const hasHumanWitch = (): boolean => {
    return hasHumanPlayerWithRole("女巫");
  };

  const voteResultDisplay = (id: number) => {
    const targetId = voteResult[id];
    const targetName = targetId ? getPlayerNameById(targetId) : "";
    if (targetId) {
      return `投了 ${targetId}号${targetName}`;
    } else { 
      return `未投票`;
    }
  };

  const handleActionClick = (action: string, callback: () => void) => {
    setActiveAction(action);
    callback();
  };

  return (
    <div style={{ padding: 20 }}>
      <Title level={3}>游戏进行</Title>
      <Space direction="vertical" style={{ width: "100%" }} size="large">
        <Card title="玩家列表">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(80px, 1fr))",
              gap: 12,
            }}
          >
            {playerStates.map((p) => (
              <div
                key={p.id}
                style={{
                  textAlign: "center",
                  padding: "8px",
                  border: "1px solid #eee",
                  borderRadius: 8,
                }}
              >
                <div style={{ fontWeight: 600 }}>
                  {p.id}.{p.name}
                </div>
                <Tag color={p.alive ? "green" : "red"}>
                  {p.alive ? "存活" : "死亡"}
                </Tag>
                {p.role && (
                  <Button
                    size="small"
                    onClick={() =>
                      setPlayerStates((prev) =>
                        prev.map((player) =>
                          player.id === p.id
                            ? { ...player, showRole: !player.showRole }
                            : player
                        )
                      )
                    }
                  >
                    {p.showRole ? p.role : "显示身份"}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card title="行动区">
          <div>
            <Text strong>操作</Text>
            <Space style={{ marginTop: 8, marginLeft: 8, marginRight: 8 }}>
              <Input
                placeholder="输入目标玩家编号"
                style={{ width: 160 }}
                value={opId ? opId.toString() : ""}
                onChange={(e) => setOpId(Number(e.target.value))}
              />
            </Space>
            <Text strong>（女巫专属）给解药，毒死</Text>
            <Space style={{ marginTop: 8, marginLeft: 8 }}>
              <Input
                placeholder="输入目标玩家编号"
                style={{ width: 160 }}
                value={poisonId ? poisonId.toString() : ""}
                onChange={(e) => setPoisonId(Number(e.target.value))}
              />
            </Space>
          </div>

          <Space direction="vertical" style={{ width: "100%", marginTop: 12 }}>
            <Space wrap>
              <Button
                style={{
                  backgroundColor:
                    activeAction === "werewolf" ? "#e6f7ff" : "#fff",
                }}
                onClick={() =>
                  handleActionClick("werewolf", handleWerewolfAction)
                }
              >
                狼人行动
              </Button>
              <Button
                style={{
                  backgroundColor: activeAction === "seer" ? "#e6f7ff" : "#fff",
                }}
                onClick={() => handleActionClick("seer", handleSeerAction)}
              >
                预言家行动
              </Button>
              <Button
                style={{
                  backgroundColor:
                    activeAction === "witch" ? "#e6f7ff" : "#fff",
                }}
                onClick={() => handleActionClick("witch", handleWitchAction)}
              >
                女巫行动
              </Button>
              <Button
                style={{
                  backgroundColor:
                    activeAction === "speech" ? "#e6f7ff" : "#fff",
                }}
                onClick={() => handleActionClick("speech", handleNpcSpeech)}
              >
                NPC轮流发言（多次点击）
              </Button>
              <Button
                style={{
                  backgroundColor:
                    activeAction === "npcVote" ? "#e6f7ff" : "#fff",
                }}
                onClick={() => handleActionClick("npcVote", handleNpcVote)}
              >
                NPC投票
              </Button>
              <Button
                style={{
                  backgroundColor:
                    activeAction === "endRound" ? "#e6f7ff" : "#fff",
                }}
                onClick={() =>
                  handleActionClick("endRound", endRoundWithLastWords)
                }
              >
                输入被投死玩家&本轮结束
              </Button>
            </Space>

            <Divider />

            <div>
              <Text strong>真人发言</Text>
              <Space style={{ marginTop: 8, marginLeft: 8 }}>
                <Input
                  placeholder="编号"
                  style={{ width: 60 }}
                  value={speakingId ? speakingId.toString() : ""}
                  onChange={(e) => setSpeakingId(Number(e.target.value))}
                />
                <Input
                  placeholder="发言内容"
                  style={{ width: 120 }}
                  value={speakingId ? speechText[speakingId] ?? "" : ""}
                  onChange={(e) => {
                    if (speakingId)
                      setSpeechText((prev) => ({
                        ...prev,
                        [speakingId]: e.target.value,
                      }));
                  }}
                />
                <Button
                  onClick={() => {
                    if (!speakingId) return message.warning("请先输入玩家编号");
                    submitSpeech(
                      speakingId ?? 0,
                      speakingId ? speechText[speakingId] : ""
                    );
                    setSpeakingId(null);
                  }}
                >
                  提交发言
                </Button>
              </Space>
            </div>
          </Space>
        </Card>

        <Card title="发言日志">
          <List
            dataSource={speechLog}
            renderItem={(item, index) => (
              <List.Item key={index}>
                <Text>{item}</Text>
              </List.Item>
            )}
          />
        </Card>

        <Card title="投票结果">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(80px, 1fr))",
              gap: 12,
            }}
          >
            {playerStates.map((p) => (
              <div
                key={p.id}
                style={{
                  textAlign: "center",
                  padding: "8px",
                  border: "1px solid #eee",
                  borderRadius: 8,
                }}
              >
                <div style={{ fontWeight: 600 }}>{p.name}</div>
                <div>{voteResultDisplay(p.id)}</div>
              </div>
            ))}
          </div>
        </Card>
      </Space>
    </div>
  );
}
