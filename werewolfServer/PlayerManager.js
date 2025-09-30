const ROLES = require("./roles");

class PlayerManager {
  constructor() {
    this.players = {};
    this.newDeath = [];
    this.verified = {};
    this.witch = { poisoned: -1, antidoted: -1 };
    // this.witch = { poisoned: -1, antidoted: 5 };
  }

  initPlayers(playerArray) {
    if (!Array.isArray(playerArray)) {
      throw new Error("输入必须是一个玩家对象数组");
    }

    this.players = {};
    playerArray.forEach((player) => {
      if (player.id != null && player.name != null && player.role != null) {
        // 如果传入的玩家数据没有 'alive' 属性，则默认为 true (存活)
        const playerWithAlive = {
          ...player,
          alive: player.alive !== false,
        };
        this.players[player.id] = playerWithAlive;
      }
    });

    console.log(
      `玩家管理器已初始化，共管理 ${Object.keys(this.players).length} 名玩家。`
    );
  }

  getNameById(id) {
    const player = this.players[id];
    return player ? player.name : null;
  }

  getIdsByRole(role) {
    console.log("getIdsByRole called with role:", role);
    return Object.values(this.players)
      .filter((player) => player.role === role)
      .map((player) => player.id);
  }

  getRoleById(id) {
    console.log("getRoleById id:", id);
    const player = Object.values(this.players).find(
      (player) => player.id === Number(id)
    );
    if (player) {
      return player.role;
    } else {
      console.warn(`警告: 找不到 ID 为 ${id} 的玩家`);
      return null;
    }
  }

  getAlivePlayerIds() {
    return Object.values(this.players)
      .filter((player) => player.alive)
      .map((player) => player.id);
  }

  setPlayerAlive(id, isAlive) {
    const player = this.players[id];
    if (player) {
      player.alive = isAlive;
      console.log(
        `玩家 ${player.name}(${id}号) 的存活状态已更新为: ${
          isAlive ? "存活" : "死亡"
        }`
      );

      if (isAlive) {
        this.newDeath = this.newDeath.filter(
          (playerId) => playerId !== player.id
        );
        console.log(`remove:${player.id} newDeath = `, this.newDeath);
      } else {
        if (!this.newDeath.includes(player.id)) {
          this.newDeath.push(player.id);
          console.log(`Add:${player.id} newDeath = `, this.newDeath);
        }
      }
      return true;
    }
    console.warn(`尝试更新不存在的玩家(${id}号)的存活状态`);
    return false;
  }

  clearNewDeath() {
    this.newDeath = [];
  }

  restart() {
    this.newDeath = [];
    this.players = {};
    this.newDeath = [];
    this.verified = {};
    this.witch = { poisoned: -1, antidoted: -1 };
  }

  getNewDeathId() {
    return this.newDeath[0];
  }

  getAllPlayers() {
    return this.players;
  }

  getAliveWolfIds() {
    return Object.values(this.players)
      .filter((player) => player.role === ROLES.WEREWOLF.role && player.alive)
      .map((player) => player.id);
  }

  getAliveNpcIds() {
    return Object.values(this.players)
      .filter((player) => player.npc && player.alive)
      .map((player) => player.id);
  }

  getAliveMenIds() {
    return Object.values(this.players)
      .filter((player) => !player.npc && player.alive)
      .map((player) => player.id);
  }

  addVerified(id) {
    const isWerewolf = this.players[id].role === ROLES.WEREWOLF.role;
    console.log("addVerified called with id:", id, "isWerewolf:", isWerewolf);
    this.verified[id] = isWerewolf;
  }

  isPoisonUsed() {
    return this.witch.poisoned !== -1;
  }

  usePoison(id) {
    this.witch.poisoned = id;
    this.setPlayerAlive(id, false);
  }

  useAntidote(id) {
    this.witch.antidoted = id;
    this.setPlayerAlive(id, true);
  }

  isAntidoteUsed() {
    return this.witch.antidoted !== -1;
  }

  getSavedAndPoisoned() {
    let result = "";
    if (this.isAntidoteUsed()) {
      result += `救了${this.witch.antidoted}号玩家 `;
    } else if (this.isPoisonUsed()) {
      result += `毒死${this.witch.poisoned}号玩家 `;
    }
    return result;
  }

  getNightEvents(round) {
    const deaths = Array.isArray(this.newDeath) ? this.newDeath : [];
    if (deaths.length === 0) {
      return `第${round}轮夜晚无事发生`;
    }
    const playerIds = deaths.join(",");
    return `第${round}轮夜晚，${playerIds}号玩家${
      deaths.length > 1 ? "被杀死" : "被杀死"
    }`;
  }

  dieLastNight(id) {
    console.log(`id:${id} newDeath = `, this.newDeath);
    console.log("dieLastNight = ", this.newDeath.includes(id));
    const idStr = String(id);
    return this.newDeath.some((deathId) => String(deathId) === idStr);
  }

  getVerified() {
    if (typeof this.verified !== "object" || this.verified === null) {
      return "";
    }
    const verificationEntries = Object.entries(this.verified);
    if (verificationEntries.length === 0) {
      return "";
    }

    const verificationParts = verificationEntries.map(([id, isWerewolf]) => {
      return `${id}号${isWerewolf ? "狼人" : "好人"}`;
    });
    return `你已验证${verificationParts.join("，")}`;
  }

  getRoleName(role) {
    const roleEntry = Object.values(ROLES).find((r) => r.role === role);
    return roleEntry ? roleEntry.cnName : "";
  }
}

// 导出一个实例，这样整个应用中都使用同一个 PlayerManager 实例
module.exports = new PlayerManager();
