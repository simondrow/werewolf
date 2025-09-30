curl -s -G -X GET "http://localhost:3000/werewolf/speech" \
  --data-urlencode "role=villager" \
  --data-urlencode "id=1" \
  --data-urlencode "speech=1号认为昨晚女巫肯定救人了，自己是平民，建议神职给大家指明目标" && echo "Villager 1 spoke."
  curl -s -X GET "http://localhost:3000/werewolf/speech?role=witch&id=2" && echo "Witch 2 spoke."
curl -s -X GET "http://localhost:3000/werewolf/speech?role=werewolf&id=3" && echo "Werewolf 3 spoke."
curl -s -X GET "http://localhost:3000/werewolf/speech?role=seer&id=4" && echo "Seer 4 spoke."
curl -s -X GET "http://localhost:3000/werewolf/speech?role=villager&id=5" && echo "Villager 5 spoke."
curl -s -X GET "http://localhost:3000/werewolf/speech?role=villager&id=6" && echo "Villager 6 spoke."

echo "All speeches finished."

curl -s -X GET "http://localhost:3000/werewolf/vote" && echo "\n投票行动指令已发送。（服务器应返回结果）"
