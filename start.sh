#!/bin/bash

# AI 图片生成服务启动脚本
# 用于云服务器部署

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# 检查虚拟环境
if [ -d "venv" ]; then
    source venv/bin/activate
elif [ -d ".venv" ]; then
    source .venv/bin/activate
fi

# 创建必要的目录
mkdir -p uploads output

# 启动 Gunicorn
echo "正在启动 AI 图片生成服务..."
echo "访问地址: http://$(hostname -I | awk '{print $1}'):5001"
echo ""

exec gunicorn -c gunicorn.conf.py wsgi:app
