# curl -s -X GET "http://localhost:3000/werewolf/action?role=werewolf&killId=6" && echo "\n狼人杀人指令已发送。（服务器应返回结果）"
curl -s -X GET "http://localhost:3000/werewolf/action?role=werewolf" && echo "\n狼人杀人指令已发送。（服务器应返回结果）"

# curl -s -X GET "http://localhost:3000/werewolf/action?role=seer&verifiedId=2" && echo "\n预言家验人指令已发送。（服务器应返回结果）"
curl -s -X GET "http://localhost:3000/werewolf/action?role=seer" && echo "\n预言家验人指令已发送。（服务器应返回结果）"

# curl -s -X GET "http://localhost:3000/werewolf/action?role=witch&saveId=6" && echo "\n女巫行动指令已发送。（服务器应返回结果）"
curl -s -X GET "http://localhost:3000/werewolf/action?role=witch" && echo "\n女巫行动指令已发送。（服务器应返回结果）"


