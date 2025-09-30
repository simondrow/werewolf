// 定义API基础URL
const API_BASE_URL = "http://localhost:3000";
// const API_BASE_URL = "http://47.86.32.112:3000";

export async function initializePlayers(data: {
  age: number;
  players: { id: number; name: string; role: string; npc: boolean }[];
}): Promise<{ msg: string }> {
  const res = await fetch(`${API_BASE_URL}/werewolf/init`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    throw new Error(res.statusText);
  }

  return res.json();
}

export async function getAction(role: string, params?: Record<string, any>) {
  const url = new URL(`${API_BASE_URL}/werewolf/action`);
  url.searchParams.set("role", role);
  if (params) {
    Object.keys(params).forEach((k) =>
      url.searchParams.set(k, String(params[k]))
    );
  }
  const res = await fetch(url.toString(), { method: "GET" });
  if (!res.ok) {
    throw new Error(res.statusText);
  }
  return res.json();
}

export async function getSpeech(id: number, speech?: string) {
  const url = new URL(`${API_BASE_URL}/werewolf/speech`);
  url.searchParams.set("id", String(id));
  if (speech) {
    url.searchParams.set("speech", speech);
  }

  const res = await fetch(url.toString(), { method: "GET" });
  if (!res.ok) {
    throw new Error(res.statusText);
  }
  return res.json();
}

export async function getNpcVote() {
  const url = new URL(`${API_BASE_URL}/werewolf/vote`);
  const res = await fetch(url.toString(), { method: "GET" });
  if (!res.ok) {
    throw new Error(res.statusText);
  }
  return res.json();
}

export async function endRound(id: number, speech?: string) {
  const url = new URL(`${API_BASE_URL}/werewolf/end_round`);
  url.searchParams.set("voteToDie", String(id));
  if (speech) {
    url.searchParams.set("speech", speech);
  }

  const res = await fetch(url.toString(), { method: "GET" });
  if (!res.ok) {
    throw new Error(res.statusText);
  }
  return res.json();
}
