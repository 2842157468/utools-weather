<script setup>
import { ref, watch } from 'vue';
import { getStoredKeys, setStoredKeys, hasApiKeys } from '../utils/storage.js';

const props = defineProps({
  show: Boolean
});

const ipKey = ref('');
const weatherKey = ref('');
const isEditMode = ref(false);
const errorMsg = ref('');

const emit = defineEmits(['save', 'skip', 'close']);

// 从本地存储加载已保存的 key
function loadSavedKeys() {
  const keys = getStoredKeys();
  if (keys.ipKey) ipKey.value = keys.ipKey;
  if (keys.weatherKey) weatherKey.value = keys.weatherKey;
}

// 监听 show 属性变化
watch(() => props.show, (newVal) => {
  if (newVal) {
    loadSavedKeys();
    // 如果已有 key，则是编辑模式
    isEditMode.value = hasApiKeys();
    errorMsg.value = '';
  }
});

function saveKeys() {
  errorMsg.value = '';

  if (!ipKey.value.trim() && !weatherKey.value.trim()) {
    errorMsg.value = '请输入两个 API Key';
    return;
  }
  if (!ipKey.value.trim()) {
    errorMsg.value = '请输入 IP 查询 Key';
    return;
  }
  if (!weatherKey.value.trim()) {
    errorMsg.value = '请输入天气查询 Key';
    return;
  }

  // 使用 uTools 存储
  setStoredKeys(ipKey.value.trim(), weatherKey.value.trim());

  emit('save', { ipKey: ipKey.value, weatherKey: weatherKey.value });
}

function closeSetup() {
  errorMsg.value = '';
  emit('close');
  if (isEditMode.value) {
    emit('skip');
  }
}

function openUrl(url) {
  if (typeof window.utools !== 'undefined' && window.utools.shellOpenExternal) {
    window.utools.shellOpenExternal(url);
  } else {
    window.open(url, '_blank');
  }
}
</script>

<template>
  <div v-if="show" class="setup-overlay">
    <div class="setup-modal">
      <div class="setup-header">
        <h2>{{ isEditMode ? '修改 API Key' : '欢迎使用天气插件' }}</h2>
        <p v-if="!isEditMode">首次使用需要配置 API Key</p>
      </div>

      <div class="setup-content">
        <div class="info-box">
          <h3>📖 使用说明</h3>
          <ol>
            <li>访问 <a href="#" @click.prevent="openUrl('https://dashboard.juhe.cn/')">dashboard.juhe.cn</a> 注册账号（手机号验证）</li>
            <li>数据中心 - 我的API - 申请新数据</li>
            <li>申请【IP地址】API（免费版每天50次）</li>
            <li>申请【天气预报】API（免费版每天50次）</li>
            <li>复制 AppKey 填入下方</li>
          </ol>
        </div>

        <!-- 错误提示 -->
        <div v-if="errorMsg" class="error-msg">{{ errorMsg }}</div>

        <div class="form-group">
          <label>IP 查询 Key</label>
          <input
            v-model="ipKey"
            type="text"
            placeholder="请输入 IP 地址查询的 AppKey"
          />
          <span class="hint">用于自动定位当前城市</span>
        </div>

        <div class="form-group">
          <label>天气查询 Key</label>
          <input
            v-model="weatherKey"
            type="text"
            placeholder="请输入天气预报的 AppKey"
          />
          <span class="hint">用于获取天气数据和生活指数</span>
        </div>
      </div>

      <div class="setup-footer">
        <button v-if="isEditMode" class="btn-secondary" @click="closeSetup">取消</button>
        <button class="btn-primary" @click="saveKeys">保存并开始使用</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.setup-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.setup-modal {
  background: white;
  border-radius: 20px;
  width: 100%;
  max-width: 480px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.setup-header {
  padding: 28px 28px 20px;
  text-align: center;
  border-bottom: 1px solid #f0f0f0;
}

.setup-header h2 {
  margin: 0 0 8px 0;
  font-size: 22px;
  color: #333;
}

.setup-header p {
  margin: 0;
  color: #888;
  font-size: 14px;
}

.setup-content {
  padding: 24px 28px;
}

.info-box {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 20px;
  border-radius: 12px;
  margin-bottom: 24px;
}

.info-box h3 {
  margin: 0 0 12px 0;
  font-size: 15px;
}

.info-box ol {
  margin: 0;
  padding-left: 18px;
  font-size: 13px;
  line-height: 1.8;
}

.info-box a {
  color: #ffd700;
  text-decoration: underline;
}

.error-msg {
  background: #ffebee;
  color: #c62828;
  padding: 12px 16px;
  border-radius: 8px;
  margin-bottom: 20px;
  font-size: 14px;
  border-left: 4px solid #ef5350;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.form-group input {
  width: 100%;
  padding: 12px 16px;
  border: 2px solid #e8e8e8;
  border-radius: 10px;
  font-size: 14px;
  transition: all 0.3s;
  box-sizing: border-box;
}

.form-group input:focus {
  outline: none;
  border-color: #667eea;
}

.form-group .hint {
  display: block;
  font-size: 12px;
  color: #999;
  margin-top: 6px;
}

.setup-footer {
  padding: 20px 28px 28px;
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  border-top: 1px solid #f0f0f0;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(102, 126, 234, 0.4);
}

.btn-secondary {
  background: #f5f5f5;
  color: #666;
  border: none;
  padding: 12px 24px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-secondary:hover {
  background: #e8e8e8;
}
</style>
