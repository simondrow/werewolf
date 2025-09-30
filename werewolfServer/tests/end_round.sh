#!/bin/zsh
# 请求狼人夜晚杀人决策（GET）
# 使用方法：
#   chmod +x tests/kill_werewolf.sh
#   ./tests/kill_werewolf.sh

# 将响应保存到临时文件并显示（便于调试 HTTP 状态码）
# curl -s -X GET "http://localhost:3000/werewolf/end_round?voteToDie=1"

curl -s -G -X GET "http://localhost:3000/werewolf/end_round?voteToDie=1" \
  --data-urlencode "voteToDie=1" \
  --data-urlencode "speech=为什么把我投死？我就是平民说了句话了，狼人太聪明了，大家要小心" && echo "Villager 1 spoke."

echo "\n完结该轮指令已发送。（服务器应返回结果）"
