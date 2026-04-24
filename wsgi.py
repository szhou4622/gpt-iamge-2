import os
import sys

# 添加项目目录到路径
project_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, project_dir)

from app import app

# 生产环境配置
app.config['DEBUG'] = False
app.config['TESTING'] = False

if __name__ == '__main__':
    app.run()
