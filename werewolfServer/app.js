const OpenAI = require("openai");
const express = require("express");
const cors = require("cors");
const process = require("process");

const playerManager = require("./PlayerManager");
const ROLES = require("./roles");
const { parse } = require("path");

const app = express();
app.use(cors());
const port = 3000;

const openaiChat = new OpenAI({
  baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
  apiKey: "sk-8f35f9dd0c7845dc91ff60757393956a",
});

const openRouter = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey:
    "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",
});

let historyInfo = "";
let currentRound = "";
let round = 1;
let aiAge;
let AIModel = "";
function generateSystemPrompt(age, deepThink = false) {
  return `你是一个专业的狼人杀AI，我们正在玩一个狼人杀游戏，由你扮演1个或多个NPC角色作出决策，用中文返回答案。注意：1. 你只有当前消息中能获取的信息，**并没有全局信息（包括但不限于人物角色）** 2. 如果要求返回值为json，请**严格返回josn**，不要包含任何其他字段！` +
    deepThink
    ? `每轮决策前，进行**非常简短**的思考，对输出结果根据约束条件进行检查即可。思考过程**不要超过50个字符**。`
    : ``;
}

async function askOpenRouter(question) {
  console.log("askOpenRouter: " + AIModel);
  const completion = await openRouter.chat.completions.create({
    extraHeaders: {},
    extraBody: {},
    model: AIModel,
    messages: [
      {
        role: "system",
        content: generateSystemPrompt(aiAge),
      },
      { role: "user", content: question },
    ],
    provider: {
      only: "google-ai-studio",
    },
  });
  return completion.choices[0].message.content;
}

let isAnswering = false;
async function askDeepSeek(question, deepThink) {
  console.log("askDeepSeek: " + AIModel);
  try {
    let fullAnswer = "";
    const messages = [
      {
        role: "system",
        content: generateSystemPrompt(aiAge, deepThink),
      },
      { role: "user", content: question },
    ];
    const stream = await openaiChat.chat.completions.create({
      model: AIModel,
      messages,
      stream: true,
      enable_thinking: deepThink,
      max_tokens: 3000,
      temperature: 0.5,
    });
    if (deepThink) {
      console.log("\n" + "=".repeat(20) + "思考过程" + "=".repeat(20));
    }
    for await (const chunk of stream) {
      const delta = chunk.choices[0].delta;
      if (
        delta.reasoning_content !== undefined &&
        delta.reasoning_content !== null
      ) {
        if (!isAnswering) {
          process.stdout.write(delta.reasoning_content);
        }
      }
      if (delta.content !== undefined && delta.content) {
        if (!isAnswering) {
          console.log("\n" + "=".repeat(20) + "完整回复" + "=".repeat(20));
          isAnswering = true;
        }
        fullAnswer += delta.content;
        process.stdout.write(delta.content);
      }
    }
    return fullAnswer;
  } catch (error) {
    console.error("Error:", error);
  }
}

/**
 * 调用 通义千问 大模型并返回回答
 * @param {string} question - 用户的问题
 * @returns {Promise<string>} - AI 的回答
 */
async function askTongYiAI(question) {
  console.log("askTongYiAI: " + AIModel);
  try {
    const completion = await openaiChat.chat.completions.create({
      model: AIModel,
      messages: [
        { role: "system", content: generateSystemPrompt(aiAge) },
        { role: "user", content: question },
      ],
    });

    // 从 API 响应中提取 AI 的回答并返回
    const aiResponse = completion.choices[0].message.content;
    return aiResponse;
  } catch (error) {
    // 错误处理：在实际应用中，你可能需要更详细的日志记录
    console.error("Error calling AI API:", error);
    throw new Error("Failed to get response from AI."); // 抛出错误，让路由处理函数捕获
  }
}

app.post("/werewolf/init", express.json(), (req, res) => {
  const event = req.body;
  if (!event || !Array.isArray(event.players)) {
    return res.status(400).json({
      error: "无效的请求格式。请在请求体中提供一个 'players' 数组。",
    });
  }
  const isValid = event.players.every(
    (player) => player.id != null && player.role != null && player.name != null
  );
  if (!isValid) {
    return res.status(400).json({
      error: "玩家数据无效。每个玩家必须包含 id, role 和 name。",
    });
  }
  try {
    // 调用 playerManager 的方法来初始化数据
    aiAge = event.age || 18;
    AIModel = event.AIModel || "deepseek-v3.1";
    resetGame();
    playerManager.initPlayers(event.players);
    console.log("AIModel: ", AIModel);
    console.log("玩家列表已初始化:", playerManager.getAllPlayers());

    // 响应客户端
    res.status(200).json({
      msg: `玩家列表已初始化，共 ${
        Object.keys(playerManager.getAllPlayers()).length
      } 名玩家。`,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

async function askAI(question, deepThink = false) {
  if (AIModel.includes("qwen")) {
    return await askTongYiAI(question);
  } else if (AIModel.includes("grok")) {
    return await askOpenRouter(question);
  }
  return await askDeepSeek(question, deepThink);
}

function getActionSentenceByRole(role) {
  const firstRound =
    round === 1
      ? "（**第一轮请随机选一位用户操作，请不要与上次游戏相同**）"
      : "";

  switch (role.toLowerCase()) {
    case ROLES.WEREWOLF.role:
      const aliveWolfIds = playerManager.getAliveWolfIds();
      console.log(
        `aliveWolfIds: ${aliveWolfIds}, length = ${aliveWolfIds.length}`
      );

      return `你扮演${aliveWolfIds}号狼人，请结合以上信息给出这${aliveWolfIds.length}位狼人的共同判断要杀谁${firstRound}。仅返回 json，示例：{"kill":N}`;
    case ROLES.SEER.role:
      const seerId = playerManager.getIdsByRole(ROLES.SEER.role)[0];
      return `你是${seerId}号预言家，${playerManager.getVerified()} 请问要验几号玩家的身份？${firstRound}仅返回json，示例：{"verify":N}。`;
    case ROLES.WITCH.role:
      // playerManager.setPlayerAlive(3, false); // 测试代码，实际使用时应删除
      const witchId = playerManager.getIdsByRole(ROLES.WITCH.role)[0];
      const saveCapable = playerManager.isAntidoteUsed()
        ? "你救人的药已用完，"
        : `你是否要救他？`;
      const poisonCapable = playerManager.isPoisonUsed()
        ? "你毒人的药已用完，"
        : `你是否要毒死当前存活的${playerManager.getAlivePlayerIds()}号玩家？（只能从这个范围内选择）`;

      console.log("saveCapable:", saveCapable);
      return `你是${witchId}号女巫，${playerManager.getNewDeathId()}号玩家被杀死了。${saveCapable}${poisonCapable}，请根据情况决策，仅返回json，示例如下：1. {"save":N} 2. {"poison":N} 3. {} （即什么也不做）`;
    case ROLES.HUNTER.role:
      const hunterId = playerManager.getIdsByRole(ROLES.HUNTER.role)[0];
      return `你是${hunterId}号猎人, 昨天晚上你被杀了。你可以开枪射杀一个人复仇，请问你是否要带走谁？，仅返回json，示例如下：1. {"kill":N} 2. {} （即不带走任何人）`;
    default:
      // 如果角色未知，返回一个通用提示
      return `你是${role}。请根据你的角色技能和游戏规则，在当前阶段做出最佳决策。`;
  }
}

function getAIResponseByRole(role, parsed, res) {
  switch (role.toLowerCase()) {
    case ROLES.WEREWOLF.role:
      if (!parsed || parsed.kill === undefined || parsed.kill === null) {
        return res.status(400).json({ error: "AI 返回缺少 kill 字段" });
      }

      const target = parsed.kill;
      if (killPlayer(target)) {
        return res.status(200).json({
          msg: `狼人杀了${target}号玩家`,
          killed: target,
          aliveIds: playerManager.getAlivePlayerIds(),
        });
      } else {
        return res
          .status(400)
          .json({ error: `狼人杀${target}失败，目标可能已死亡` });
      }
    case ROLES.SEER.role:
      if (!parsed || parsed.verify === undefined || parsed.verify === null) {
        return res.status(400).json({ error: "AI 返回缺少 verify 字段" });
      }

      const number = parsed.verify;
      console.log("预言家要查验的目标 ID:", number);
      const verified = playerManager.addVerified(number);
      console.log(`执行验证：目标 ${number}`);

      return res.status(200).json({
        msg: `预言家查验了${number}号玩家，${
          playerManager.players[number].role === ROLES.WEREWOLF.role
            ? "是狼人"
            : "不是狼人"
        }`,
        aliveIds: playerManager.getAlivePlayerIds(),
      });
    case ROLES.WITCH.role:
      if (!parsed) {
        return res.status(400).json({ error: "AI 返回为空" });
      }
      console.log("女巫行动结果：", parsed);

      const save = parsed.save;
      const poison = parsed.poison;
      let message;
      if (save != null && save !== undefined) {
        message = `女巫救了${save}号玩家`;
        playerManager.useAntidote(save);
      } else if (poison != null && poison !== undefined) {
        message = `女巫毒死了${poison}号玩家`;
        playerManager.usePoison(poison);
      } else {
        message = `女巫选择不行动`;
      }

      console.log(message);
      return res.status(200).json({
        msg: message,
        aliveIds: playerManager.getAlivePlayerIds(),
      });
    case ROLES.HUNTER.role:
      const shootId = parsed.kill;
      if (killPlayer(shootId)) {
        return res.status(200).json({
          msg: `猎人杀了${shootId}号玩家`,
          killed: shootId,
          aliveIds: playerManager.getAlivePlayerIds(),
        });
      } else {
        return res
          .status(400)
          .json({ error: `猎人射杀杀${target}失败，目标可能已死亡` });
      }
    default:
      // 如果角色未知，返回一个通用提示
      return res.status(200).json({
        message: "default no action",
        aliveIds: playerManager.getAlivePlayerIds(),
      });
  }
}

function killPlayer(id) {
  const targetId = Number(id);
  const aliveIds = playerManager.getAlivePlayerIds();
  if (!aliveIds.includes(targetId) && !aliveIds.includes(String(targetId))) {
    return false;
  }

  const killed = playerManager.setPlayerAlive(targetId, false);
  console.log(
    `设置${targetId}号玩家死亡， setPlayerAlive：${
      killed ? "success" : "failed"
    }`
  );
  if (killed) {
    return true;
  } else {
    return false;
  }
}

app.get("/werewolf/action", async (req, res) => {
  try {
    const role = req.query.role;
    if (!role) {
      return res.status(400).json({ error: "缺少必需的参数: role" });
    }

    if (
      role === ROLES.WEREWOLF.role &&
      req.query.killId != null &&
      req.query.killId != undefined
    ) {
      const target = req.query.killId;
      if (killPlayer(target)) {
        return res.status(200).json({
          msg: `狼人杀了${target}号玩家`,
          killed: target,
          aliveIds: playerManager.getAlivePlayerIds(),
        });
      } else {
        return res
          .status(400)
          .json({ error: `狼人杀${target}失败，目标可能已死亡` });
      }
    } else if (
      role === ROLES.SEER.role &&
      req.query.verifiedId != null &&
      req.query.verifiedId != undefined
    ) {
      const number = req.query.verifiedId;
      return res.status(200).json({
        msg: `预言家查验了${number}号玩家，${
          playerManager.players[number].role === ROLES.WEREWOLF.role
            ? "是狼人"
            : "不是狼人"
        }`,
        aliveIds: playerManager.getAlivePlayerIds(),
      });
    } else if (role === ROLES.WITCH.role) {
      const poisonId = req.query.poisonId;
      const saveId = req.query.saveId;
      if (poisonId != null && poisonId != undefined) {
        if (poisonId === 0) {
          return res.status(200).json({
            msg: `女巫本轮未行动`,
            aliveIds: playerManager.getAlivePlayerIds(),
          });
        } else {
          playerManager.usePoison(poisonId);
          return res.status(200).json({
            msg: `女巫毒死了${poisonId}号玩家`,
            aliveIds: playerManager.getAlivePlayerIds(),
          });
        }
      }
      if (saveId != null && saveId != undefined) {
        if (saveId === 0) {
          return res.status(200).json({
            msg: `女巫本轮未行动`,
            aliveIds: playerManager.getAlivePlayerIds(),
          });
        } else {
          playerManager.useAntidote(saveId);
          return res.status(200).json({
            msg: `女巫救了${saveId}号玩家`,
            aliveIds: playerManager.getAlivePlayerIds(),
          });
        }
      }
    } else if (
      role === ROLES.JUDGE.role &&
      req.query.killId != null &&
      req.query.killId != undefined
    ) {
      const target = req.query.killId;
      if (killPlayer(target)) {
        historyInfo += `，${target}号玩家被投死。`;
        return res.status(200).json({
          msg: `${target}号玩家被大家投死了！`,
          killed: target,
          aliveIds: playerManager.getAlivePlayerIds(),
        });
      } else {
        return res.status(400).json({ error: `未能成功投死${target}号玩家` });
      }
    } else if (
      role === ROLES.HUNTER.role &&
      req.query.killId != null &&
      req.query.killId != undefined
    ) {
      const target = req.query.killId;
      if (target === 0) {
        return res.status(200).json({
          msg: `猎人选择谁也不带走`,
          aliveIds: playerManager.getAlivePlayerIds(),
        });
      } else {
        if (killPlayer(target)) {
          historyInfo += `，${target}号玩家被猎人枪杀！`;
          return res.status(200).json({
            msg: `${target}号玩家被猎人枪杀！`,
            killed: target,
            aliveIds: playerManager.getAlivePlayerIds(),
          });
        } else {
          return res
            .status(400)
            .json({ error: `猎人未能成功杀死${target}号玩家` });
        }
      }
    }

    const currentPhase = `第${round}轮夜晚`;
    const actionSentence = getActionSentenceByRole(role);
    const question = `当前阶段：${currentPhase}，存活玩家：${playerManager.getAlivePlayerIds()}.
    历史信息：${historyInfo}
    本轮信息：${currentRound}
    本轮动作：${actionSentence}`;
    console.log("发送给 AI 的问题：", question);
    const aiRaw = await askAI(question);
    console.log("aiRaw: ", aiRaw);

    let parsed = null;
    try {
      parsed = parseJson(aiRaw);
    } catch (e) {
      console.error("AI 返回不含 JSON:", aiRaw);
      return res.status(400).json({ error: "AI 返回格式错误，需为 JSON" });
    }
    return getAIResponseByRole(role, parsed, res);
  } catch (error) {
    console.error("处理 /werewolf/action/ 时发生错误：", error);
    res.status(500).json({ error: error.message });
  }
});

function getSpecialWords(id, role) {
  let specialWords = "";
  if (role === ROLES.SEER.role) {
    specialWords = playerManager.getVerified();
  } else if (role == ROLES.WITCH.role) {
    specialWords = playerManager.getSavedAndPoisoned();
  }

  const roleName = playerManager.getRoleName(role);
  if (playerManager.dieLastNight(id)) {
    return `你是${id}号${roleName} ${specialWords} 本轮你被杀了。请参考以上信息做出本轮发言（speech为本轮完整发言，extract为概括结论，有自己的id但无身份）。返回json示例：{"speech": "","extract": ""}`;
  }

  return `你是${id}号${roleName}，${specialWords}。请参考以上信息做出本轮发言（speech为本轮完整发言，不要轻易暴露自己的身份，注意每局狼人必须且只能杀一个人。extract为概括结论，有自己的id但无身份）。返回json示例：{"speech": "","extract": ""}`;
}

app.get("/werewolf/speech", async (req, res) => {
  try {
    const id = req.query.id;
    if (!id) {
      return res.status(400).json({ error: "缺少必需的参数: req.query" });
    }

    if (!historyInfo.includes(`第${round}轮夜晚`)) {
      historyInfo += playerManager.getNightEvents(round);
    }
    const speech = req.query.speech;
    console.log("外部传入 speech = ", speech);
    if (speech != null && speech !== undefined) {
      currentRound += speech + " ";
      return res
        .status(200)
        .json({ msg: `玩家${id}发言成功`, id: id, speech: speech });
    }

    const role = playerManager.getRoleById(id);
    if (!role) {
      return res.status(400).json({ error: "玩家不存在" });
    }
    const speechResult = await fetchSpeech(id, role, res);
    return res.status(200).json(speechResult);
  } catch (error) {
    console.error("处理 /werewolf/speech 时发生错误：", error);
    res.status(500).json({ error: error.message });
  }
});

async function fetchSpeech(id, role) {
  const currentPhase = `第${round}轮白天，存活玩家：${playerManager.getAlivePlayerIds()}`;
  const actionSentence = getSpecialWords(id, role) + "**请用中文返回结果**";
  const question = `当前阶段：${currentPhase}
    历史信息：${historyInfo}
    本轮信息：${currentRound}
    本轮动作：${actionSentence}`;
  console.log("发送给 AI 的问题：", question);
  const aiRaw = await askAI(question);
  console.log("aiRaw = ", aiRaw);

  let parsed = null;
  try {
    parsed = parseJson(aiRaw);
  } catch (e) {
    throw new Error("AI 返回不含 JSON:" + aiRaw);
  }

  if (!parsed || parsed.speech === undefined || parsed.extract === null) {
    throw new Error("AI 返回缺少字段" + parsed);
  }
  currentRound += parsed.extract + " ";
  console.log("speech = ", parsed.speech);
  console.log("extract = ", parsed.extract);
  return {
    msg: `玩家${id}发言成功`,
    id: id,
    speech: parsed.speech,
  };
}

app.get("/werewolf/vote", async (req, res) => {
  try {
    const currentPhase = `第${round}轮白天，存活玩家：${playerManager.getAlivePlayerIds()}`;
    const actionSentence = `当前为投票阶段，请结合以上信息，代表${playerManager.getAliveNpcIds()}号NPC玩家（投票结果的第一个参数，NPC玩家id）完成投票。每个NPC各一票(**禁止弃权，第一轮如果无结论就随机但禁止投${playerManager.getAliveMenIds()}号禁止平均投票和一人一票**)，投向${playerManager.getAlivePlayerIds()}玩家(**投票结果的第二个参数，投向目标**）。返回投票结果列表，并将本轮信息进行极致缩写。返回示例json：{"voteCounts": {"NPC玩家id": 投向目标即认为是狼人的玩家id},"extract": ""}。`;

    const question = `当前阶段：${currentPhase}
    历史信息：${historyInfo}
    本轮信息：${currentRound}
    本轮动作：${actionSentence}`;
    console.log("werewolf/vote：", question);
    const aiRaw = await askAI(question);
    console.log("aiRaw = ", aiRaw);

    let parsed = null;
    try {
      parsed = parseJson(aiRaw);
    } catch (e) {
      console.error("AI 返回不含 JSON:", aiRaw);
      return res.status(400).json({ error: "AI 返回格式错误，需为 JSON" });
    }

    if (!parsed || parsed.voteCounts === undefined || parsed.extract === null) {
      return res.status(400).json({ error: "AI 返回缺少字段" + parsed });
    }
    historyInfo += parsed.extract;
    console.log("parsed.voteCounts = ", parsed.voteCounts);
    console.log("extract = ", parsed.extract);
    return res.status(200).json({
      voteCounts: parsed.voteCounts,
    });
  } catch (error) {
    console.error("处理 /werewolf/vote 时发生错误：", error);
    res.status(500).json({ error: error.message });
  }
});

app.get("/werewolf/end_round", async (req, res) => {
  try {
    console.log(`第${round}轮结束`);
    round += 1;
    currentRound = "";
    playerManager.clearNewDeath();
    console.log("完结该轮，开始下一轮");

    return res.status(200).json({ msg: "完结该轮，开始下一轮" });
  } catch (error) {
    console.error("处理 /werewolf/end_round 时发生错误：", error);
    res.status(500).json({ error: error.message });
  }
});

function parseJson(aiRaw) {
  let content = aiRaw.replace(/^\uFEFF/, "").trim();
  const steps = [];

  // 步骤1: 尝试移除 Markdown 包装
  const markdownMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (markdownMatch) {
    content = markdownMatch[1].trim();
    steps.push("移除Markdown");
  }

  // 步骤2: 尝试提取 JSON 对象（移除前缀文本）
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    const extracted = jsonMatch[0];
    if (extracted !== content) {
      content = extracted;
      steps.push("提取JSON对象");
    }
  }

  // 步骤3: 解析 JSON
  try {
    const parsed = JSON.parse(content);
    console.log(`✓ 解析成功 [${steps.join(" → ") || "直接解析"}]`);
    return parsed;
  } catch (e) {
    console.error(`✗ 解析失败 [已执行: ${steps.join(" → ")}]`);
    console.error(`错误: ${e.message}`);
    console.error(`内容预览: ${content.substring(0, 200)}`);
    throw new Error("JSON解析失败");
  }
}

function resetGame() {
  historyInfo = "";
  currentRound = "";
  round = 1;
  playerManager.restart();
}

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}/`);
});
