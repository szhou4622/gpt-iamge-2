# AI 图片生成器

基于 DMXAPI 的智能图片生成与编辑 Web 服务。

## 功能特性

- **文生图**：通过文字描述生成高质量图片
- **图片编辑**：上传图片并输入编辑指令，AI 自动完成编辑
- **模型选择**：支持 GPT Image 1.5/1/1-mini、DALL-E 3 等多种模型
- **尺寸自定义**：支持多种比例（1:1、16:9、9:16 等）和分辨率选择
- **历史记录**：自动保存生成的图片，支持查看和下载
- **响应式设计**：适配桌面和移动设备

## 技术栈

- **后端**：Python Flask
- **前端**：HTML5 + CSS3 + Vanilla JavaScript
- **API**：DMXAPI (OpenAI 兼容接口)
- **部署**：Gunicorn + Nginx（推荐）

## 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/您的用户名/gpt-image-2.git
cd gpt-image-2
```

### 2. 安装依赖

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 3. 启动服务

开发环境：
```bash
python3 app.py
```

生产环境：
```bash
./start.sh
```

### 4. 访问服务

打开浏览器访问 `http://localhost:5001`

## 部署到云服务器

### 使用 Gunicorn 部署

```bash
# 安装依赖
pip install -r requirements.txt

# 使用启动脚本
./start.sh
```

### 使用 Systemd 守护进程

```bash
# 安装 supervisor
apt install -y supervisor

# 创建配置文件
cat > /etc/supervisor/conf.d/gpt-image.conf << 'EOF'
[program:gpt-image]
directory=/opt/gpt-image-2
command=/opt/gpt-image-2/venv/bin/gunicorn -c gunicorn.conf.py wsgi:app
autostart=true
autorestart=true
user=root
stdout_logfile=/var/log/gpt-image.log
stderr_logfile=/var/log/gpt-image-error.log
EOF

# 启动服务
supervisorctl reread
supervisorctl update
supervisorctl start gpt-image
```

### 配置 Nginx 反向代理

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:5001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /output {
        alias /opt/gpt-image-2/output;
        expires 30d;
    }
}
```

## 配置说明

### API Key 配置

在网页界面输入您的 DMXAPI Key（格式：`sk-...`），可选择保存到本地浏览器。

### 支持的模型

- `gpt-image-1.5`（推荐）
- `gpt-image-1`
- `gpt-image-1-mini`
- `dall-e-3`

### 图片尺寸

支持比例：智能、1:1、2:3、3:4、9:16、4:3、3:2、16:9、21:9

支持分辨率：480P、720P、1080P、2K、4K

## 项目结构

```
gpt-image-2/
├── app.py              # Flask 后端主程序
├── wsgi.py             # WSGI 入口文件
├── gunicorn.conf.py    # Gunicorn 配置文件
├── start.sh            # 启动脚本
├── requirements.txt    # Python 依赖
├── README.md           # 项目说明
├── templates/
│   └── index.html      # 前端页面
├── static/
│   ├── app.js          # 前端逻辑
│   └── style.css       # 样式文件
├── uploads/            # 上传文件目录
└── output/             # 生成图片目录
```

## 注意事项

1. **API Key 安全**：请勿将 API Key 硬编码在代码中，建议通过环境变量或前端输入
2. **文件存储**：生成的图片保存在 `output/` 目录，建议定期清理
3. **超时设置**：图片生成可能需要 10-60 秒，已设置 300 秒超时
4. **并发限制**：根据 DMXAPI 套餐限制并发请求数

## 许可证

MIT License
