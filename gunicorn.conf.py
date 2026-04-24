import os
import multiprocessing

# 绑定地址和端口
bind = "0.0.0.0:5001"

# 工作进程数
workers = multiprocessing.cpu_count() * 2 + 1

# 工作模式
worker_class = "sync"

# 超时时间（秒）
timeout = 300

# 保持连接时间
keepalive = 5

# 最大请求数（防止内存泄漏）
max_requests = 1000
max_requests_jitter = 50

# 日志配置
accesslog = "-"
errorlog = "-"
loglevel = "info"

# 进程名称
proc_name = "gpt-image-app"

# 守护进程模式（后台运行）
daemon = False

# 工作目录
chdir = os.path.dirname(os.path.abspath(__file__))

# 预加载应用
preload_app = True
