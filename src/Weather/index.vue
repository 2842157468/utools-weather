<script setup>
import { ref, onMounted, computed } from 'vue';
import { getCurrentCityWeather, getWeather, getLifeIndex, hasApiKeys, getLastCity, saveCity } from '../api/weather.js';
import ApiKeySetup from '../components/ApiKeySetup.vue';

const loading = ref(true);
const error = ref('');
const weatherData = ref(null);
const searchCity = ref('');
const lifeIndexData = ref(null);
const apiKeySetupRef = ref(null);
const showSetup = ref(false);
const isFirstLoad = ref(true);

const weatherThemes = {
  '晴': { bg: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)', card: '#fff8e7', icon: '☀️' },
  '多云': { bg: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)', card: '#f0f9ff', icon: '⛅' },
  '阴': { bg: 'linear-gradient(135deg, #cfd9df 0%, #e2ebf0 100%)', card: '#f5f7fa', icon: '☁️' },
  '小雨': { bg: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', card: '#e8eaf6', icon: '🌦️' },
  '中雨': { bg: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', card: '#e3f2fd', icon: '🌧️' },
  '大雨': { bg: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)', card: '#e0f7fa', icon: '⛈️' },
  '雷阵雨': { bg: 'linear-gradient(135deg, #13547a 0%, #80d0c7 100%)', card: '#e0f2f1', icon: '⛈️' },
  '雪': { bg: 'linear-gradient(135deg, #e6e9f0 0%, #eef1f5 100%)', card: '#fafafa', icon: '❄️' },
  '雾': { bg: 'linear-gradient(135deg, #d7d2cc 0%, #304352 100%)', card: '#eceff1', icon: '🌫️' },
  '霾': { bg: 'linear-gradient(135deg, #8e9eab 0%, #eef2f3 100%)', card: '#f5f5f5', icon: '😷' }
};

const weatherIconMap = {
  '晴': '☀️', '多云': '⛅', '阴': '☁️', '小雨': '🌦️', '中雨': '🌧️',
  '大雨': '⛈️', '暴雨': '⛈️', '雷阵雨': '⛈️', '雪': '❄️', '小雪': '🌨️',
  '中雪': '🌨️', '大雪': '❄️', '雾': '🌫️', '霾': '😷', '沙尘': '🌪️',
  '大风': '💨', '台风': '🌀'
};

const lifeIndexIcons = {
  'kongtiao': '❄️', 'guomin': '🤧', 'shushidu': '😊', 'chuanyi': '👔',
  'diaoyu': '🎣', 'ganmao': '💊', 'ziwaixian': '☀️', 'xiche': '🚗',
  'yundong': '⚽', 'daisan': '☂️'
};

const lifeIndexNames = {
  'kongtiao': '空调', 'guomin': '过敏', 'shushidu': '舒适度', 'chuanyi': '穿衣',
  'diaoyu': '钓鱼', 'ganmao': '感冒', 'ziwaixian': '紫外线', 'xiche': '洗车',
  'yundong': '运动', 'daisan': '带伞'
};

const getWeatherIcon = (weather) => {
  for (const key in weatherIconMap) {
    if (weather && weather.includes(key)) return weatherIconMap[key];
  }
  return '🌤️';
};

const getWeatherTheme = (weather) => {
  for (const key in weatherThemes) {
    if (weather && weather.includes(key)) return weatherThemes[key];
  }
  return { bg: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', card: '#ffffff', icon: '🌤️' };
};

const getAqiLevel = (aqi) => {
  const num = parseInt(aqi);
  if (num <= 50) return { level: '优', color: '#00c853', bg: '#e8f5e9' };
  if (num <= 100) return { level: '良', color: '#ffd600', bg: '#fffde7' };
  if (num <= 150) return { level: '轻度', color: '#ff9100', bg: '#fff3e0' };
  if (num <= 200) return { level: '中度', color: '#ff1744', bg: '#ffebee' };
  if (num <= 300) return { level: '重度', color: '#aa00ff', bg: '#f3e5f5' };
  return { level: '严重', color: '#7e0023', bg: '#efebe9' };
};

const currentWeather = computed(() => weatherData.value?.realtime || {});
const futureWeather = computed(() => weatherData.value?.future?.slice(0, 7) || []);
const city = computed(() => weatherData.value?.city || '');
const theme = computed(() => getWeatherTheme(currentWeather.value.info));
const aqiInfo = computed(() => {
  const aqi = currentWeather.value.aqi;
  return aqi ? getAqiLevel(aqi) : null;
});

const parsedLifeIndex = computed(() => {
  if (!lifeIndexData.value) return [];
  let data = lifeIndexData.value;

  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch (e) {
      return [{ icon: '📋', title: '生活指数', desc: data }];
    }
  }

  if (typeof data === 'object' && data !== null) {
    const items = [];
    const lifeData = data.life || data;

    for (const [key, value] of Object.entries(lifeData)) {
      if (value && typeof value === 'object' && value.v) {
        items.push({
          icon: lifeIndexIcons[key] || '📌',
          title: lifeIndexNames[key] || key,
          value: value.v,
          desc: value.des
        });
      }
    }
    return items;
  }

  return [{ icon: '📋', title: '生活指数', desc: String(data) }];
});

const chartData = computed(() => {
  return futureWeather.value.map((day) => {
    const temps = day.temperature?.split('/') || ['0°', '0°'];
    // API返回格式是 "低温/高温"，需要交换
    const low = parseInt(temps[0]?.replace('°', '') || 0);
    const high = parseInt(temps[1]?.replace('°', '') || 0);
    return {
      date: day.date?.slice(5) || '',
      high,
      low,
      weather: day.weather,
      icon: getWeatherIcon(day.weather)
    };
  });
});

const chartPaths = computed(() => {
  if (chartData.value.length === 0) return null;

  const width = 700;
  const height = 120;
  const padding = { top: 25, right: 30, bottom: 20, left: 30 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const allTemps = chartData.value.flatMap(d => [d.high, d.low]);
  const maxTemp = Math.max(...allTemps) + 2;
  const minTemp = Math.min(...allTemps) - 2;
  const tempRange = maxTemp - minTemp || 1;

  const getX = (i) => padding.left + (i / (chartData.value.length - 1)) * chartWidth;
  const getY = (temp) => padding.top + (1 - (temp - minTemp) / tempRange) * chartHeight;

  const highPoints = chartData.value.map((d, i) => ({ x: getX(i), y: getY(d.high), temp: d.high }));
  const lowPoints = chartData.value.map((d, i) => ({ x: getX(i), y: getY(d.low), temp: d.low }));

  const createPath = (points) => {
    if (points.length < 2) return '';
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const cpx1 = prev.x + (curr.x - prev.x) / 3;
      const cpx2 = prev.x + 2 * (curr.x - prev.x) / 3;
      path += ` C ${cpx1} ${prev.y}, ${cpx2} ${curr.y}, ${curr.x} ${curr.y}`;
    }
    return path;
  };

  return {
    highPath: createPath(highPoints),
    lowPath: createPath(lowPoints),
    highPoints,
    lowPoints
  };
});

// 格式化错误信息
function formatError(err) {
  const msg = err.message || String(err);
  
  // API 次数超限
  if (msg.includes('超过每日') || msg.includes('10012') || msg.includes('请求次数')) {
    return '📊 API 调用次数已用完\n\n免费版每天限制 50 次调用，请明天再试或升级套餐。';
  }
  
  // Key 无效
  if (msg.includes('KEY') || msg.includes('key') || msg.includes('10001')) {
    return '🔑 API Key 无效\n\n请检查输入的 Key 是否正确，或重新申请。';
  }
  
  // 城市不存在
  if (msg.includes('城市') || msg.includes('207301') || msg.includes('暂不支持')) {
    return '📍 城市不存在\n\n请检查城市名称是否正确。';
  }
  
  return msg;
}

async function loadWeather() {
  // 检查是否已配置 API Key
  if (!hasApiKeys()) {
    showSetup.value = true;
    loading.value = false;
    return;
  }

  // 优先加载上次保存的城市（包括手动搜索的）
  const lastCity = getLastCity();
  if (lastCity && isFirstLoad.value) {
    searchCity.value = lastCity;
    await searchWeather();
    isFirstLoad.value = false;
    return;
  }

  loading.value = true;
  error.value = '';
  try {
    const data = await getCurrentCityWeather();
    weatherData.value = data.weather;
    lifeIndexData.value = data.lifeIndex;
  } catch (err) {
    error.value = formatError(err);
  } finally {
    loading.value = false;
    isFirstLoad.value = false;
  }
}

async function searchWeather() {
  if (!searchCity.value.trim()) return;

  // 检查是否已配置 API Key
  if (!hasApiKeys()) {
    showSetup.value = true;
    return;
  }

  loading.value = true;
  error.value = '';
  try {
    const [weatherRes, lifeRes] = await Promise.all([
      getWeather(searchCity.value),
      getLifeIndex(searchCity.value)
    ]);
    if (weatherRes.error_code !== 0) throw new Error(weatherRes.reason || '查询失败');
    weatherData.value = weatherRes.result;
    weatherData.value.city = searchCity.value;
    lifeIndexData.value = lifeRes.result;
    // 保存搜索的城市
    saveCity(searchCity.value);
  } catch (err) {
    error.value = formatError(err);
  } finally {
    loading.value = false;
  }
}

function handleKeyPress(e) {
  if (e.key === 'Enter') searchWeather();
}

function onApiKeySaved() {
  showSetup.value = false;
  // 保存 key 后自动加载天气
  loadWeather();
}

function openSettings() {
  showSetup.value = true;
}

onMounted(() => loadWeather());
</script>

<template>
  <div class="weather-app" :style="{ background: theme.bg }">
    <!-- API Key 设置组件 -->
    <ApiKeySetup ref="apiKeySetupRef" :show="showSetup" @save="onApiKeySaved" @skip="showSetup = false" @close="showSetup = false" />

    <!-- 搜索栏 -->
    <div class="search-bar">
      <div class="search-box">
        <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"></circle>
          <path d="m21 21-4.35-4.35"></path>
        </svg>
        <input v-model="searchCity" type="text" placeholder="搜索城市..." @keypress="handleKeyPress" />
        <button @click="searchWeather">搜索</button>
      </div>
      <button class="settings-btn" @click="openSettings" title="设置 API Key">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="3"></circle>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
        </svg>
      </button>
    </div>

    <div v-if="loading" class="center-content">
      <div class="spinner"></div>
      <p>正在获取天气...</p>
    </div>

    <div v-else-if="error" class="center-content">
      <p>{{ error }}</p>
      <button class="retry-btn" @click="loadWeather">重试</button>
    </div>

    <div v-else-if="weatherData" class="main-content">
      <!-- 当前天气 -->
      <div class="current-card" :style="{ background: theme.card }">
        <div class="current-header">
          <div class="location">
            <h1>{{ city }}</h1>
            <span class="date">{{ new Date().toLocaleDateString() }}</span>
          </div>
          <div class="aqi-badge" v-if="aqiInfo" :style="{ background: aqiInfo.bg, color: aqiInfo.color }">
            空气{{ aqiInfo.level }}
          </div>
        </div>

        <div class="current-body">
          <div class="temp-display">
            <span class="big-icon">{{ getWeatherIcon(currentWeather.info) }}</span>
            <span class="big-temp">{{ currentWeather.temperature }}°</span>
          </div>
          <div class="weather-text">{{ currentWeather.info }}</div>
        </div>

        <div class="current-details">
          <div class="detail-item">
            <span class="d-label">湿度</span>
            <span class="d-value">{{ currentWeather.humidity || '--' }}%</span>
          </div>
          <div class="detail-item">
            <span class="d-label">风向</span>
            <span class="d-value">{{ currentWeather.direct || '--' }}</span>
          </div>
          <div class="detail-item">
            <span class="d-label">风力</span>
            <span class="d-value">{{ currentWeather.power || '--' }}</span>
          </div>
        </div>
      </div>

      <!-- 未来预报 + 气温趋势 合并卡片 -->
      <div class="forecast-chart-card" :style="{ background: theme.card }">
        <!-- 预报列表在上方 -->
        <div class="forecast-list">
          <div v-for="(day, index) in chartData" :key="index" class="forecast-day">
            <div class="day-date">{{ day.date }}</div>
            <div class="day-icon">{{ day.icon }}</div>
            <div class="day-weather">{{ day.weather }}</div>
            <div class="day-temp-range">
              <span class="high-temp">{{ day.high }}°</span>
              <span class="temp-line">/</span>
              <span class="low-temp">{{ day.low }}°</span>
            </div>
          </div>
        </div>

        <!-- 气温趋势图在下方 -->
        <div class="chart-section">
          <svg viewBox="0 0 700 130" class="temp-chart">
            <defs>
              <linearGradient id="highGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" style="stop-color:#ff7043" />
                <stop offset="100%" style="stop-color:#ffab91" />
              </linearGradient>
              <linearGradient id="lowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" style="stop-color:#42a5f5" />
                <stop offset="100%" style="stop-color:#90caf9" />
              </linearGradient>
            </defs>
            <path v-if="chartPaths.highPath" :d="chartPaths.highPath" fill="none" stroke="url(#highGrad)" stroke-width="3" stroke-linecap="round" />
            <g v-for="(point, i) in chartPaths.highPoints" :key="'h'+i">
              <circle :cx="point.x" :cy="point.y" r="4" fill="#ff7043" stroke="white" stroke-width="2" />
              <text :x="point.x" :y="point.y - 10" text-anchor="middle" fill="#ff7043" font-size="11" font-weight="bold">{{ point.temp }}°</text>
            </g>
            <path v-if="chartPaths.lowPath" :d="chartPaths.lowPath" fill="none" stroke="url(#lowGrad)" stroke-width="3" stroke-linecap="round" />
            <g v-for="(point, i) in chartPaths.lowPoints" :key="'l'+i">
              <circle :cx="point.x" :cy="point.y" r="4" fill="#42a5f5" stroke="white" stroke-width="2" />
              <text :x="point.x" :y="point.y + 16" text-anchor="middle" fill="#42a5f5" font-size="11" font-weight="bold">{{ point.temp }}°</text>
            </g>
          </svg>
          <div class="legend-bar">
            <span><span class="dot high"></span>最高温</span>
            <span><span class="dot low"></span>最低温</span>
          </div>
        </div>
      </div>

      <!-- 生活指数 独占一排 -->
      <div class="life-section" :style="{ background: theme.card }" v-if="parsedLifeIndex.length > 0">
        <h3 class="section-title">
          <span class="title-icon">🌟</span>
          生活指数
        </h3>
        <div class="life-grid">
          <div v-for="(item, index) in parsedLifeIndex" :key="index" class="life-card-item">
            <div class="life-icon">{{ item.icon }}</div>
            <div class="life-content">
              <div class="life-title">{{ item.title }}</div>
              <div class="life-value">{{ item.value }}</div>
              <div class="life-desc">{{ item.desc }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.weather-app {
  min-height: 100vh;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  transition: background 0.5s ease;
}

.search-bar {
  max-width: 800px;
  margin: 0 auto 20px;
  display: flex;
  gap: 12px;
  align-items: center;
}

.search-box {
  flex: 1;
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  padding: 4px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.search-icon {
  width: 20px;
  height: 20px;
  color: #999;
  margin: 0 12px;
}

.search-box input {
  flex: 1;
  border: none;
  background: transparent;
  padding: 12px 0;
  font-size: 15px;
  outline: none;
}

.search-box button {
  background: rgba(0, 0, 0, 0.8);
  color: white;
  border: none;
  padding: 10px 24px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.search-box button:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.settings-btn {
  width: 44px;
  height: 44px;
  background: rgba(255, 255, 255, 0.95);
  border: none;
  border-radius: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.settings-btn:hover {
  background: white;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.settings-btn svg {
  width: 20px;
  height: 20px;
  color: #666;
}

.center-content {
  text-align: center;
  padding: 80px 20px;
  color: white;
}

.center-content p {
  white-space: pre-line;
  line-height: 1.6;
  max-width: 400px;
  margin: 0 auto;
}

.spinner {
  width: 40px;
  height: 40px;
  margin: 0 auto 16px;
  border: 3px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.retry-btn {
  margin-top: 16px;
  padding: 10px 24px;
  border: none;
  border-radius: 8px;
  background: white;
  color: #333;
  font-weight: 500;
  cursor: pointer;
}

.main-content {
  max-width: 800px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 当前天气卡片 */
.current-card {
  border-radius: 24px;
  padding: 28px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  transition: background 0.5s ease;
}

.current-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
}

.location h1 {
  margin: 0;
  font-size: 28px;
  font-weight: 600;
  color: #333;
}

.date {
  font-size: 13px;
  color: #888;
}

.aqi-badge {
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

.current-body {
  text-align: center;
  margin-bottom: 24px;
}

.temp-display {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
}

.big-icon {
  font-size: 64px;
}

.big-temp {
  font-size: 80px;
  font-weight: 300;
  color: #333;
  line-height: 1;
}

.weather-text {
  font-size: 20px;
  color: #666;
  margin-top: 8px;
}

.current-details {
  display: flex;
  justify-content: center;
  gap: 50px;
  padding-top: 20px;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
}

.detail-item {
  text-align: center;
}

.d-label {
  display: block;
  font-size: 12px;
  color: #888;
  margin-bottom: 4px;
}

.d-value {
  display: block;
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

/* 预报+图表合并卡片 */
.forecast-chart-card {
  border-radius: 24px;
  padding: 24px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  transition: background 0.5s ease;
}

/* 预报列表 - 日期与图表对齐 */
.forecast-list {
  display: flex;
  justify-content: space-between;
  padding: 0 30px;
  margin-bottom: 8px;
}

.forecast-day {
  text-align: center;
  padding: 12px 0;
  flex: 1;
  min-width: 0;
  transition: all 0.3s ease;
}

.day-date {
  font-size: 13px;
  color: #666;
  font-weight: 500;
  margin-bottom: 8px;
}

.day-icon {
  font-size: 32px;
  margin-bottom: 6px;
}

.day-weather {
  font-size: 12px;
  color: #555;
  margin-bottom: 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.day-temp-range {
  font-size: 14px;
  font-weight: 600;
}

.high-temp {
  color: #ff7043;
}

.low-temp {
  color: #42a5f5;
}

.temp-line {
  color: #ccc;
  margin: 0 2px;
}

.chart-section {
  padding: 0;
}

.temp-chart {
  width: 100%;
  height: 130px;
}

.legend-bar {
  display: flex;
  justify-content: center;
  gap: 24px;
  margin-top: 8px;
  font-size: 12px;
  color: #666;
}

.legend-bar span {
  display: flex;
  align-items: center;
  gap: 6px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.dot.high {
  background: #ff7043;
}

.dot.low {
  background: #42a5f5;
}

/* 生活指数区域 */
.life-section {
  border-radius: 24px;
  padding: 24px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  transition: background 0.5s ease;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 20px 0;
  font-size: 18px;
  color: #333;
}

.title-icon {
  font-size: 22px;
}

.life-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 16px;
}

.life-card-item {
  background: rgba(255, 255, 255, 0.7);
  border-radius: 16px;
  padding: 20px 14px;
  text-align: center;
  transition: all 0.3s ease;
  border: 1px solid rgba(0, 0, 0, 0.05);
  min-height: 140px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.life-card-item:hover {
  background: rgba(255, 255, 255, 0.95);
  transform: translateY(-3px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
}

.life-icon {
  font-size: 28px;
  margin-bottom: 10px;
}

.life-content {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}

.life-title {
  font-size: 13px;
  color: #888;
}

.life-value {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  line-height: 1.3;
}

.life-desc {
  font-size: 12px;
  color: #666;
  line-height: 1.5;
  margin-top: 4px;
}

@media (max-width: 768px) {
  .forecast-list {
    padding: 0 20px;
    overflow-x: auto;
  }

  .forecast-day {
    min-width: 80px;
    flex-shrink: 0;
  }

  .life-grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
  }

  .life-card-item {
    min-height: 120px;
    padding: 16px 10px;
  }

  .life-desc {
    font-size: 11px;
  }

  .big-temp {
    font-size: 60px;
  }

  .big-icon {
    font-size: 48px;
  }
}

@media (max-width: 480px) {
  .forecast-list {
    padding: 0 15px;
    gap: 8px;
  }

  .forecast-day {
    min-width: 65px;
  }

  .day-icon {
    font-size: 24px;
  }

  .day-weather {
    font-size: 11px;
  }

  .life-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }

  .life-card-item {
    min-height: 110px;
    padding: 14px 8px;
  }

  .life-value {
    font-size: 14px;
  }

  .life-desc {
    font-size: 10px;
  }

  .current-details {
    gap: 30px;
  }
}
</style>
