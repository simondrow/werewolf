#!/bin/zsh
# 请求狼人夜晚杀人决策（GET）
# 使用方法：
#   chmod +x tests/kill_werewolf.sh
#   ./tests/kill_werewolf.sh

# 将响应保存到临时文件并显示（便于调试 HTTP 状态码）
curl -s -G -X GET "http://localhost:3000/werewolf/speech" \
  --data-urlencode "role=witch" \
  --data-urlencode "id=1" \
  --data-urlencode "speech=1号跳女巫，说救了被杀的2号" && echo "witch 1 spoke."
curl -s -X GET "http://localhost:3000/werewolf/speech?role=villager&id=2" && echo "Villager 2 spoke."
curl -s -X GET "http://localhost:3000/werewolf/speech?role=werewolf&id=3" && echo "Werewolf 3 spoke."
curl -s -X GET "http://localhost:3000/werewolf/speech?role=seer&id=4" && echo "Seer 4 spoke."
curl -s -X GET "http://localhost:3000/werewolf/speech?role=villager&id=5" && echo "Villager 5 spoke."
curl -s -X GET "http://localhost:3000/werewolf/speech?role=villager&id=6" && echo "Villager 6 spoke."

echo "All speeches finished."
