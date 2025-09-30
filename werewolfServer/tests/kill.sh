#!/bin/zsh
# 请求狼人夜晚杀人决策（GET）
# 使用方法：
#   chmod +x tests/kill_werewolf.sh
#   ./tests/kill_werewolf.sh

# 将响应保存到临时文件并显示（便于调试 HTTP 状态码）
curl -s -X GET "http://localhost:3000/werewolf/action?role=werewolf"
# http://47.86.32.112:3000/werewolf/action?role=werewolf#

echo "\n狼人杀人指令已发送。（服务器应返回结果）"
