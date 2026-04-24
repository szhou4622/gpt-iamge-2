import os
import base64
import requests
from datetime import datetime
from flask import Flask, render_template, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename

app = Flask(__name__)
CORS(app)

# 配置
UPLOAD_FOLDER = 'uploads'
OUTPUT_FOLDER = 'output'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp'}

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB

# 确保文件夹存在
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(OUTPUT_FOLDER, exist_ok=True)

# DMXAPI 配置
DMXAPI_BASE_URL = "https://www.dmxapi.cn/v1"

# 默认模型列表
DEFAULT_MODELS = [
    {"value": "gpt-image-1.5", "label": "GPT Image 1.5", "recommended": True},
    {"value": "gpt-image-1", "label": "GPT Image 1"},
    {"value": "gpt-image-1-mini", "label": "GPT Image 1 Mini"},
    {"value": "dall-e-3", "label": "DALL-E 3"},
]

# 比例与尺寸映射
ASPECT_RATIOS = {
    "auto": {"label": "智能", "icon": "smart"},
    "1:1": {"label": "1:1", "width": 1024, "height": 1024},
    "2:3": {"label": "2:3", "width": 1024, "height": 1536},
    "3:4": {"label": "3:4", "width": 1024, "height": 1365},
    "9:16": {"label": "9:16", "width": 1024, "height": 1820},
    "4:3": {"label": "4:3", "width": 1024, "height": 768},
    "3:2": {"label": "3:2", "width": 1024, "height": 682},
    "16:9": {"label": "16:9", "width": 1024, "height": 576},
    "21:9": {"label": "21:9", "width": 1024, "height": 439},
}

# 分辨率映射
RESOLUTIONS = {
    "480p": {"label": "标清 480P", "scale": 0.5},
    "720p": {"label": "高清 720P", "scale": 0.75},
    "1080p": {"label": "全高清 1080P", "scale": 1.0},
    "2k": {"label": "高清 2K", "scale": 1.5},
    "4k": {"label": "超清 4K", "scale": 2.0, "recommended": True},
}


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def get_api_key():
    """从请求中获取 API Key"""
    api_key = request.headers.get('X-API-Key', '')
    if not api_key and request.is_json:
        api_key = request.json.get('api_key', '')
    return api_key


def calculate_size(ratio, resolution, custom_width=None, custom_height=None):
    """计算最终尺寸"""
    if custom_width and custom_height:
        return f"{int(custom_width)}x{int(custom_height)}"

    if ratio == "auto":
        return "auto"

    ratio_info = ASPECT_RATIOS.get(ratio, ASPECT_RATIOS["1:1"])
    res_info = RESOLUTIONS.get(resolution, RESOLUTIONS["1080p"])

    base_width = ratio_info.get("width", 1024)
    base_height = ratio_info.get("height", 1024)
    scale = res_info["scale"]

    width = int(base_width * scale)
    height = int(base_height * scale)

    # DMXAPI 限制：最大 2048x2048
    width = min(width, 2048)
    height = min(height, 2048)

    return f"{width}x{height}"


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/models', methods=['GET'])
def get_models():
    """获取支持的模型列表"""
    return jsonify({
        "success": True,
        "models": DEFAULT_MODELS
    })


@app.route('/api/config', methods=['GET'])
def get_config():
    """获取前端配置"""
    return jsonify({
        "success": True,
        "aspect_ratios": ASPECT_RATIOS,
        "resolutions": RESOLUTIONS
    })


@app.route('/api/generate', methods=['POST'])
def generate_image():
    """生成图片（文生图）"""
    try:
        data = request.json
        api_key = get_api_key()

        if not api_key:
            return jsonify({"success": False, "error": "请提供 API Key"}), 400

        prompt = data.get('prompt', '').strip()
        if not prompt:
            return jsonify({"success": False, "error": "请输入图片描述"}), 400

        model = data.get('model', 'gpt-image-1.5')
        n = min(int(data.get('n', 1)), 10)

        # 尺寸计算
        ratio = data.get('ratio', '1:1')
        resolution = data.get('resolution', '1080p')
        custom_width = data.get('custom_width')
        custom_height = data.get('custom_height')
        size = calculate_size(ratio, resolution, custom_width, custom_height)

        # 构建请求
        payload = {
            "prompt": prompt,
            "n": n,
            "model": model,
            "size": size,
        }

        # 可选参数
        quality = data.get('quality', 'auto')
        if quality and quality != 'auto':
            payload["quality"] = quality

        output_format = data.get('output_format', 'png')
        if output_format:
            payload["output_format"] = output_format

        background = data.get('background', 'auto')
        if background and background != 'auto':
            payload["background"] = background

        headers = {
            "Authorization": api_key,
            "Content-Type": "application/json"
        }

        app.logger.info(f"[生成图片] 请求参数: {payload}")

        # 调用 DMXAPI
        response = requests.post(
            f"{DMXAPI_BASE_URL}/images/generations",
            json=payload,
            headers=headers,
            timeout=300
        )

        app.logger.info(f"[生成图片] 响应状态: {response.status_code}")

        if response.status_code != 200:
            error_text = response.text
            app.logger.error(f"[生成图片] 错误响应: {error_text}")
            return jsonify({"success": False, "error": f"API 错误 ({response.status_code}): {error_text}"}), 500

        result = response.json()

        # 保存图片
        saved_images = []
        if 'data' in result and len(result['data']) > 0:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

            for i, image_data in enumerate(result['data']):
                if 'b64_json' in image_data:
                    image_bytes = base64.b64decode(image_data['b64_json'])
                    filename = f"generated_{timestamp}_{i+1}.png"
                    filepath = os.path.join(OUTPUT_FOLDER, filename)

                    with open(filepath, 'wb') as f:
                        f.write(image_bytes)

                    saved_images.append({
                        "filename": filename,
                        "url": f"/output/{filename}",
                        "size": len(image_bytes)
                    })

        return jsonify({
            "success": True,
            "images": saved_images,
            "params": payload
        })

    except requests.exceptions.RequestException as e:
        app.logger.error(f"[生成图片] 请求异常: {str(e)}")
        return jsonify({"success": False, "error": f"API 请求失败: {str(e)}"}), 500
    except Exception as e:
        app.logger.error(f"[生成图片] 异常: {str(e)}")
        return jsonify({"success": False, "error": str(e)}), 500


@app.route('/api/edit', methods=['POST'])
def edit_image():
    """编辑图片（图生图）"""
    try:
        api_key = request.headers.get('X-API-Key', '') or request.form.get('api_key', '')

        if not api_key:
            return jsonify({"success": False, "error": "请提供 API Key"}), 400

        prompt = request.form.get('prompt', '').strip()
        if not prompt:
            return jsonify({"success": False, "error": "请输入编辑指令"}), 400

        model = request.form.get('model', 'gpt-image-1.5')

        # 检查是否有上传的文件
        if 'images' not in request.files:
            return jsonify({"success": False, "error": "请上传至少一张图片"}), 400

        files = request.files.getlist('images')
        if not files or files[0].filename == '':
            return jsonify({"success": False, "error": "请上传有效的图片文件"}), 400

        # 保存上传的图片
        image_paths = []
        for file in files:
            if file and allowed_file(file.filename):
                filename = secure_filename(file.filename)
                timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                filename = f"{timestamp}_{filename}"
                filepath = os.path.join(UPLOAD_FOLDER, filename)
                file.save(filepath)
                image_paths.append(filepath)

        if not image_paths:
            return jsonify({"success": False, "error": "上传的文件格式不支持"}), 400

        # 构建 multipart 请求
        files_data = []
        for path in image_paths:
            files_data.append(('image[]', open(path, 'rb')))

        data = {
            "prompt": prompt,
            "model": model,
            "n": min(int(request.form.get('n', 1)), 10)
        }

        headers = {
            "Authorization": api_key
        }

        app.logger.info(f"[编辑图片] 请求参数: {data}")

        # 调用 DMXAPI
        response = requests.post(
            f"{DMXAPI_BASE_URL}/images/edits",
            data=data,
            files=files_data,
            headers=headers,
            timeout=300
        )

        app.logger.info(f"[编辑图片] 响应状态: {response.status_code}")

        # 关闭文件
        for _, f in files_data:
            f.close()

        if response.status_code != 200:
            error_text = response.text
            app.logger.error(f"[编辑图片] 错误响应: {error_text}")
            return jsonify({"success": False, "error": f"API 错误 ({response.status_code}): {error_text}"}), 500

        result = response.json()

        # 保存结果图片
        saved_images = []
        if 'data' in result and len(result['data']) > 0:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

            for i, image_data in enumerate(result['data']):
                if 'b64_json' in image_data:
                    image_bytes = base64.b64decode(image_data['b64_json'])
                    filename = f"edited_{timestamp}_{i+1}.png"
                    filepath = os.path.join(OUTPUT_FOLDER, filename)

                    with open(filepath, 'wb') as f:
                        f.write(image_bytes)

                    saved_images.append({
                        "filename": filename,
                        "url": f"/output/{filename}",
                        "size": len(image_bytes)
                    })

        return jsonify({
            "success": True,
            "images": saved_images,
            "params": data
        })

    except requests.exceptions.RequestException as e:
        app.logger.error(f"[编辑图片] 请求异常: {str(e)}")
        return jsonify({"success": False, "error": f"API 请求失败: {str(e)}"}), 500
    except Exception as e:
        app.logger.error(f"[编辑图片] 异常: {str(e)}")
        return jsonify({"success": False, "error": str(e)}), 500


@app.route('/output/<filename>')
def serve_output(filename):
    """提供生成的图片访问"""
    return send_from_directory(OUTPUT_FOLDER, filename)


@app.route('/api/download/<filename>')
def download_file(filename):
    """下载生成的图片"""
    try:
        filepath = os.path.join(OUTPUT_FOLDER, filename)
        if not os.path.exists(filepath):
            return jsonify({"success": False, "error": "文件不存在"}), 404

        return send_from_directory(
            OUTPUT_FOLDER,
            filename,
            as_attachment=True,
            download_name=filename
        )
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route('/api/history', methods=['GET'])
def get_history():
    """获取历史生成的图片列表"""
    try:
        images = []
        for filename in sorted(os.listdir(OUTPUT_FOLDER), reverse=True):
            if filename.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')):
                filepath = os.path.join(OUTPUT_FOLDER, filename)
                stat = os.stat(filepath)
                images.append({
                    "filename": filename,
                    "url": f"/output/{filename}",
                    "download_url": f"/api/download/{filename}",
                    "created": datetime.fromtimestamp(stat.st_mtime).strftime("%Y-%m-%d %H:%M:%S"),
                    "size": stat.st_size
                })
        return jsonify({"success": True, "images": images[:50]})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


if __name__ == '__main__':
    import logging
    logging.basicConfig(level=logging.INFO)
    app.run(host='0.0.0.0', port=5001, debug=False)
