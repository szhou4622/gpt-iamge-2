// 配置
const CONFIG = {
    aspectRatios: {
        "auto": { label: "智能", icon: "smart" },
        "1:1": { label: "1:1", width: 1024, height: 1024 },
        "2:3": { label: "2:3", width: 1024, height: 1536 },
        "3:4": { label: "3:4", width: 1024, height: 1365 },
        "9:16": { label: "9:16", width: 1024, height: 1820 },
        "4:3": { label: "4:3", width: 1024, height: 768 },
        "3:2": { label: "3:2", width: 1024, height: 682 },
        "16:9": { label: "16:9", width: 1024, height: 576 },
        "21:9": { label: "21:9", width: 1024, height: 439 },
    },
    resolutions: {
        "480p": { label: "标清 480P", scale: 0.5 },
        "720p": { label: "高清 720P", scale: 0.75 },
        "1080p": { label: "全高清 1080P", scale: 1.0 },
        "2k": { label: "高清 2K", scale: 1.5 },
        "4k": { label: "超清 4K", scale: 2.0, recommended: true },
    },
    defaultModels: [
        { value: "gpt-image-1.5", label: "GPT Image 1.5", recommended: true },
        { value: "gpt-image-1", label: "GPT Image 1" },
        { value: "gpt-image-1-mini", label: "GPT Image 1 Mini" },
        { value: "dall-e-3", label: "DALL-E 3" },
    ]
};

// 状态
let state = {
    mode: 'generate',
    selectedRatio: '1:1',
    selectedResolution: '1080p',
    selectedModel: 'gpt-image-1.5',
    customModel: '',
    uploadedFiles: [],
    isLinked: true,
    currentRatio: { width: 1024, height: 1024 }
};

// DOM 元素
const elements = {};

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    initElements();
    initEventListeners();
    renderModelPresets();
    renderRatioGrid();
    renderResolutionOptions();
    loadApiKey();
    loadHistory();
    updateFinalSize();
});

function initElements() {
    elements.apiKey = document.getElementById('apiKey');
    elements.saveApiKey = document.getElementById('saveApiKey');
    elements.modeBtns = document.querySelectorAll('.mode-btn');
    elements.generatePanel = document.getElementById('generatePanel');
    elements.editPanel = document.getElementById('editPanel');
    elements.prompt = document.getElementById('prompt');
    elements.promptLength = document.getElementById('promptLength');
    elements.enhancePrompt = document.getElementById('enhancePrompt');
    elements.modelPresets = document.getElementById('modelPresets');
    elements.customModel = document.getElementById('customModel');
    elements.ratioGrid = document.getElementById('ratioGrid');
    elements.resolutionOptions = document.getElementById('resolutionOptions');
    elements.customWidth = document.getElementById('customWidth');
    elements.customHeight = document.getElementById('customHeight');
    elements.linkSize = document.getElementById('linkSize');
    elements.finalSize = document.getElementById('finalSize');
    elements.advancedToggle = document.getElementById('advancedToggle');
    elements.advancedOptions = document.getElementById('advancedOptions');
    elements.imageCount = document.getElementById('imageCount');
    elements.quality = document.getElementById('quality');
    elements.outputFormat = document.getElementById('outputFormat');
    elements.background = document.getElementById('background');
    elements.generateBtn = document.getElementById('generateBtn');
    elements.uploadArea = document.getElementById('uploadArea');
    elements.imageUpload = document.getElementById('imageUpload');
    elements.uploadPreview = document.getElementById('uploadPreview');
    elements.editPrompt = document.getElementById('editPrompt');
    elements.editModelPresets = document.getElementById('editModelPresets');
    elements.editCustomModel = document.getElementById('editCustomModel');
    elements.editBtn = document.getElementById('editBtn');
    elements.resultSection = document.getElementById('resultSection');
    elements.resultGrid = document.getElementById('resultGrid');
    elements.historyGrid = document.getElementById('historyGrid');
    elements.refreshHistory = document.getElementById('refreshHistory');
    elements.loadingOverlay = document.getElementById('loadingOverlay');
    elements.loadingText = document.getElementById('loadingText');
}

function initEventListeners() {
    elements.modeBtns.forEach(btn => {
        btn.addEventListener('click', () => switchMode(btn.dataset.mode));
    });

    elements.saveApiKey.addEventListener('change', saveApiKey);
    elements.prompt.addEventListener('input', updatePromptLength);
    elements.enhancePrompt.addEventListener('click', enhancePrompt);

    elements.customModel.addEventListener('input', (e) => {
        state.customModel = e.target.value;
        if (e.target.value) {
            state.selectedModel = e.target.value;
            document.querySelectorAll('#modelPresets .model-option').forEach(el => el.classList.remove('selected'));
        }
    });

    elements.editCustomModel.addEventListener('input', (e) => {
        state.customModel = e.target.value;
        if (e.target.value) {
            state.selectedModel = e.target.value;
            document.querySelectorAll('#editModelPresets .model-option').forEach(el => el.classList.remove('selected'));
        }
    });

    elements.linkSize.addEventListener('click', toggleLink);
    elements.customWidth.addEventListener('input', handleWidthInput);
    elements.customHeight.addEventListener('input', handleHeightInput);

    elements.advancedToggle.addEventListener('click', toggleAdvanced);
    elements.generateBtn.addEventListener('click', generateImage);
    elements.editBtn.addEventListener('click', editImage);

    elements.uploadArea.addEventListener('click', () => elements.imageUpload.click());
    elements.uploadArea.addEventListener('dragover', handleDragOver);
    elements.uploadArea.addEventListener('dragleave', handleDragLeave);
    elements.uploadArea.addEventListener('drop', handleDrop);
    elements.imageUpload.addEventListener('change', handleFileSelect);

    elements.refreshHistory.addEventListener('click', loadHistory);
}

function handleWidthInput(e) {
    const val = parseInt(e.target.value) || 0;
    if (val > 0 && state.isLinked && state.currentRatio) {
        const ratio = state.currentRatio.height / state.currentRatio.width;
        elements.customHeight.value = Math.round(val * ratio);
    }
    updateFinalSize();
}

function handleHeightInput(e) {
    const val = parseInt(e.target.value) || 0;
    if (val > 0 && state.isLinked && state.currentRatio) {
        const ratio = state.currentRatio.width / state.currentRatio.height;
        elements.customWidth.value = Math.round(val * ratio);
    }
    updateFinalSize();
}

function renderModelPresets() {
    const html = CONFIG.defaultModels.map(model => `
        <div class="model-option ${model.value === state.selectedModel ? 'selected' : ''}" data-model="${model.value}">
            <span class="model-name">${model.label}</span>
            ${model.recommended ? '<span class="model-badge">推荐</span>' : ''}
        </div>
    `).join('');

    elements.modelPresets.innerHTML = html;
    elements.editModelPresets.innerHTML = html;

    document.querySelectorAll('#modelPresets .model-option').forEach(el => {
        el.addEventListener('click', () => selectModel(el.dataset.model, 'generate'));
    });
    document.querySelectorAll('#editModelPresets .model-option').forEach(el => {
        el.addEventListener('click', () => selectModel(el.dataset.model, 'edit'));
    });
}

function renderRatioGrid() {
    const ratios = Object.entries(CONFIG.aspectRatios);
    const html = ratios.map(([key, ratio]) => `
        <div class="ratio-option ${key === state.selectedRatio ? 'selected' : ''}" data-ratio="${key}">
            <div class="ratio-icon ${ratio.icon || ''}"></div>
            <span>${ratio.label}</span>
        </div>
    `).join('');

    elements.ratioGrid.innerHTML = html;

    document.querySelectorAll('.ratio-option').forEach(el => {
        el.addEventListener('click', () => selectRatio(el.dataset.ratio));
    });
}

function renderResolutionOptions() {
    const resolutions = Object.entries(CONFIG.resolutions);
    const html = resolutions.map(([key, res]) => `
        <div class="resolution-option ${key === state.selectedResolution ? 'selected' : ''}" data-resolution="${key}">
            <span class="res-label">${res.label}</span>
            ${res.recommended ? '<span class="res-badge">推荐</span>' : ''}
        </div>
    `).join('');

    elements.resolutionOptions.innerHTML = html;

    document.querySelectorAll('.resolution-option').forEach(el => {
        el.addEventListener('click', () => selectResolution(el.dataset.resolution));
    });
}

function selectModel(model, panel) {
    state.selectedModel = model;
    state.customModel = '';
    if (panel === 'generate') {
        elements.customModel.value = '';
    } else {
        elements.editCustomModel.value = '';
    }

    document.querySelectorAll('.model-option').forEach(el => {
        el.classList.toggle('selected', el.dataset.model === model);
    });
}

function selectRatio(ratio) {
    state.selectedRatio = ratio;
    const ratioInfo = CONFIG.aspectRatios[ratio];

    if (ratioInfo && ratioInfo.width && ratioInfo.height) {
        state.currentRatio = { width: ratioInfo.width, height: ratioInfo.height };
    }

    document.querySelectorAll('.ratio-option').forEach(el => {
        el.classList.toggle('selected', el.dataset.ratio === ratio);
    });

    updateFinalSize();
}

function selectResolution(resolution) {
    state.selectedResolution = resolution;

    document.querySelectorAll('.resolution-option').forEach(el => {
        el.classList.toggle('selected', el.dataset.resolution === resolution);
    });

    updateFinalSize();
}

function toggleLink() {
    state.isLinked = !state.isLinked;
    elements.linkSize.classList.toggle('active', state.isLinked);
    elements.linkSize.textContent = state.isLinked ? '🔗' : '🔓';
}

function updateFinalSize() {
    const customW = parseInt(elements.customWidth.value) || 0;
    const customH = parseInt(elements.customHeight.value) || 0;

    if (customW && customH) {
        elements.finalSize.textContent = `${customW}x${customH}`;
        return;
    }

    if (state.selectedRatio === 'auto') {
        elements.finalSize.textContent = 'auto';
        return;
    }

    const ratio = CONFIG.aspectRatios[state.selectedRatio];
    const resolution = CONFIG.resolutions[state.selectedResolution];

    if (ratio && resolution) {
        const width = Math.min(Math.round(ratio.width * resolution.scale), 2048);
        const height = Math.min(Math.round(ratio.height * resolution.scale), 2048);
        elements.finalSize.textContent = `${width}x${height}`;
    }
}

function switchMode(mode) {
    state.mode = mode;

    elements.modeBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    elements.generatePanel.classList.toggle('active', mode === 'generate');
    elements.editPanel.classList.toggle('active', mode === 'edit');
}

function toggleAdvanced() {
    const isOpen = elements.advancedOptions.style.display !== 'none';
    elements.advancedOptions.style.display = isOpen ? 'none' : 'block';
    elements.advancedToggle.classList.toggle('open', !isOpen);
}

function updatePromptLength() {
    elements.promptLength.textContent = elements.prompt.value.length;
}

function enhancePrompt() {
    const prompt = elements.prompt.value.trim();
    if (!prompt) {
        showToast('请先输入提示词', 'error');
        return;
    }
    const enhanced = `High quality, detailed, professional: ${prompt}`;
    elements.prompt.value = enhanced;
    updatePromptLength();
    showToast('提示词已优化', 'success');
}

function handleDragOver(e) {
    e.preventDefault();
    elements.uploadArea.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    elements.uploadArea.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    elements.uploadArea.classList.remove('dragover');
    const files = Array.from(e.dataTransfer.files).filter(file => file.type.startsWith('image/'));
    addFiles(files);
}

function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    addFiles(files);
}

function addFiles(files) {
    state.uploadedFiles = [...state.uploadedFiles, ...files].slice(0, 16);
    renderUploadPreview();
}

function removeFile(index) {
    state.uploadedFiles.splice(index, 1);
    renderUploadPreview();
}

function renderUploadPreview() {
    if (state.uploadedFiles.length === 0) {
        elements.uploadPreview.innerHTML = '';
        return;
    }

    elements.uploadPreview.innerHTML = state.uploadedFiles.map((file, index) => `
        <div class="preview-item">
            <img src="${URL.createObjectURL(file)}" alt="预览">
            <button class="preview-remove" onclick="removeFile(${index})">×</button>
        </div>
    `).join('');
}

function saveApiKey() {
    if (elements.saveApiKey.checked) {
        localStorage.setItem('dmx_api_key', elements.apiKey.value);
        showToast('API Key 已保存到本地', 'success');
    } else {
        localStorage.removeItem('dmx_api_key');
    }
}

function loadApiKey() {
    const saved = localStorage.getItem('dmx_api_key');
    if (saved) {
        elements.apiKey.value = saved;
        elements.saveApiKey.checked = true;
    }
}

function getApiKey() {
    return elements.apiKey.value.trim();
}

async function generateImage() {
    const apiKey = getApiKey();
    if (!apiKey) {
        showToast('请输入 API Key', 'error');
        elements.apiKey.focus();
        return;
    }

    const prompt = elements.prompt.value.trim();
    if (!prompt) {
        showToast('请输入图片描述', 'error');
        elements.prompt.focus();
        return;
    }

    showLoading('正在生成图片...');

    try {
        const customW = parseInt(elements.customWidth.value) || null;
        const customH = parseInt(elements.customHeight.value) || null;

        const payload = {
            prompt: prompt,
            model: state.selectedModel,
            ratio: state.selectedRatio,
            resolution: state.selectedResolution,
            n: parseInt(elements.imageCount.value) || 1,
            quality: elements.quality.value,
            output_format: elements.outputFormat.value,
            background: elements.background.value,
        };

        if (customW && customH) {
            payload.custom_width = customW;
            payload.custom_height = customH;
        }

        const response = await fetch('/api/generate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-API-Key': apiKey
            },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (result.success) {
            displayResults(result.images);
            showToast(`成功生成 ${result.images.length} 张图片`, 'success');
            loadHistory();
        } else {
            showToast(result.error || '生成失败', 'error');
        }
    } catch (error) {
        showToast('请求失败: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

async function editImage() {
    const apiKey = getApiKey();
    if (!apiKey) {
        showToast('请输入 API Key', 'error');
        return;
    }

    const prompt = elements.editPrompt.value.trim();
    if (!prompt) {
        showToast('请输入编辑指令', 'error');
        return;
    }

    if (state.uploadedFiles.length === 0) {
        showToast('请上传至少一张图片', 'error');
        return;
    }

    showLoading('正在编辑图片...');

    try {
        const formData = new FormData();
        formData.append('prompt', prompt);
        formData.append('model', state.selectedModel);
        formData.append('api_key', apiKey);
        formData.append('n', '1');

        state.uploadedFiles.forEach(file => {
            formData.append('images', file);
        });

        const response = await fetch('/api/edit', {
            method: 'POST',
            headers: {
                'X-API-Key': apiKey
            },
            body: formData
        });

        const result = await response.json();

        if (result.success) {
            displayResults(result.images);
            showToast('图片编辑完成', 'success');
            loadHistory();
        } else {
            showToast(result.error || '编辑失败', 'error');
        }
    } catch (error) {
        showToast('请求失败: ' + error.message, 'error');
    } finally {
        hideLoading();
    }
}

function displayResults(images) {
    if (!images || images.length === 0) return;

    elements.resultSection.style.display = 'block';
    elements.resultGrid.innerHTML = images.map(img => `
        <div class="result-item">
            <img src="${img.url}" alt="生成的图片" loading="lazy">
            <div class="result-actions">
                <button onclick="downloadImage('${img.url}')">下载</button>
                <button onclick="copyImage('${img.url}')">复制链接</button>
            </div>
        </div>
    `).join('');

    elements.resultSection.scrollIntoView({ behavior: 'smooth' });
}

async function loadHistory() {
    try {
        const response = await fetch('/api/history');
        const result = await response.json();

        if (result.success && result.images.length > 0) {
            elements.historyGrid.innerHTML = result.images.map((img, index) => `
                <div class="history-item" id="hist-item-${index}">
                    <img src="${img.url}" alt="历史图片" loading="lazy">
                    <div class="history-overlay">
                        <button class="history-action-btn view-btn" onclick="event.stopPropagation(); viewImage('${img.url}')" title="查看">
                            👁️
                        </button>
                        <button class="history-action-btn download-btn" onclick="event.stopPropagation(); downloadHistoryImage('${img.download_url}', '${img.filename}')" title="下载到本地">
                            ⬇️
                        </button>
                    </div>
                </div>
            `).join('');
        } else {
            elements.historyGrid.innerHTML = '<div class="history-empty">暂无历史记录</div>';
        }
    } catch (error) {
        console.error('加载历史记录失败:', error);
    }
}

function downloadHistoryImage(downloadUrl, filename) {
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = filename;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        document.body.removeChild(a);
    }, 100);
    showToast('开始下载: ' + filename, 'success');
}

function downloadImage(url) {
    const a = document.createElement('a');
    a.href = url;
    a.download = url.split('/').pop();
    a.click();
}

function copyImage(url) {
    navigator.clipboard.writeText(window.location.origin + url).then(() => {
        showToast('链接已复制', 'success');
    });
}

function viewImage(url) {
    window.open(url, '_blank');
}

function showLoading(text) {
    elements.loadingText.textContent = text;
    elements.loadingOverlay.style.display = 'flex';
}

function hideLoading() {
    elements.loadingOverlay.style.display = 'none';
}

function showToast(message, type) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}
