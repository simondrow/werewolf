# Node.js Example Project

This is a simple Node.js server application example that demonstrates basic HTTP server functionality.

## Project Description

This project creates a basic HTTP server that listens on 0.0.0.0:corresponding port and returns a "Hello World!" message. The project supports both development and production environment modes.

## Environment

This project runs on a Debian 12 system with Node.js, which is pre-configured in the Devbox environment. You don't need to worry about setting up Node.js or system dependencies yourself. The development environment includes all necessary tools for building and running Node.js applications. If you need to make adjustments to match your specific requirements, you can modify the configuration files accordingly.

## Project Execution
**Development mode:** For normal development environment, simply enter Devbox and run `bash entrypoint.sh` in the terminal.
**Production mode:** After release, the project will be automatically packaged into a Docker image and deployed according to the `entrypoint.sh` script and command parameters.

## API Readme
### /werewolf/init
POST
- players : 玩家列表 (必需)
- AIModel : 大模型类型 (必需)
- age : AI智力年龄 (可选)



### /werewolf/action
- role : 角色类型 (必需)
- killId : 狼人杀人目标ID (狼人角色可选)
- verifiedId : 预言家查验目标ID (预言家角色可选)
- poisonId : 女巫毒人目标ID (女巫角色可选)
- saveId : 女巫救人目标ID (女巫角色可选)

{
  "msg": "动作结果描述",
  "killed": id,
  "verifyResult": bool,
  "poisoned": id,
  "saved": id,
  "aliveIds": [存活玩家ID列表]
}

{
  "error": "错误信息"
}

### /werewolf/speech
- id : 发言玩家id
- speech : 真人玩家发言内容（可选）

{
  "speech": "发言内容",
  "id": 发言玩家id,
}

{
  "error": "错误信息"
}

### /werewolf/vote
{
  voteCounts: {"3": 2,"4": 3} //{"NPC玩家id": 投票认为是狼人的玩家id}
}

### /werewolf/end_round
- voteToDie : 投死玩家id
- speech : 真人玩家发言内容（可选）

- speech : NPC玩家发言内容（可选）




