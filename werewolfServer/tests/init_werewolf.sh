#!/bin/zsh
# 初始化狼人杀测试脚本：向 /werewolf/init 发送 players 列表
# 使用方法：
#   chmod +x tests/init_werewolf.sh
#   ./tests/init_werewolf.sh

curl -s -X POST http://localhost:3000/werewolf/init \
  -H "Content-Type: application/json" \
  -d @- <<'JSON'
{
  "age": 10,
  "players": [
    {"id": 1, "name": "卓尔", "role": "villager", "npc": false},
    {"id": 2, "name": "美美", "role": "witch", "npc": true},
    {"id": 3, "name": "乐乐", "role": "werewolf", "npc": true},
    {"id": 4, "name": "小明", "role": "seer", "npc": true},
    {"id": 5, "name": "红红", "role": "villager", "npc": true},
    {"id": 6, "name": "圆圆", "role": "villager", "npc": true}
  ]
}
JSON

echo "\n初始化请求已发送。（服务器应返回初始化结果）"
