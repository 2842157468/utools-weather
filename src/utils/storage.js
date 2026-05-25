// uTools 存储封装
// 在 preload 脚本中，utools 是全局可用的

const STORAGE_KEYS = {
  IP_KEY: 'weather_ip_key',
  WEATHER_KEY: 'weather_key',
  LAST_CITY: 'weather_last_city'
};

// 检查是否在 uTools 环境中
function isUTools() {
  return typeof window.utools !== 'undefined' && window.utools.dbStorage;
}

// 获取存储值
export function getStorage(key, defaultValue = '') {
  if (isUTools()) {
    return window.utools.dbStorage.getItem(key) || defaultValue;
  }
  // 降级使用 localStorage（开发环境）
  return localStorage.getItem(key) || defaultValue;
}

// 设置存储值
export function setStorage(key, value) {
  if (isUTools()) {
    window.utools.dbStorage.setItem(key, value);
  } else {
    // 降级使用 localStorage（开发环境）
    localStorage.setItem(key, value);
  }
}

// 删除存储值
export function removeStorage(key) {
  if (isUTools()) {
    window.utools.dbStorage.removeItem(key);
  } else {
    localStorage.removeItem(key);
  }
}

// API Key 相关
export function getStoredKeys() {
  return {
    ipKey: getStorage(STORAGE_KEYS.IP_KEY),
    weatherKey: getStorage(STORAGE_KEYS.WEATHER_KEY)
  };
}

export function setStoredKeys(ipKey, weatherKey) {
  setStorage(STORAGE_KEYS.IP_KEY, ipKey);
  setStorage(STORAGE_KEYS.WEATHER_KEY, weatherKey);
}

export function hasApiKeys() {
  const keys = getStoredKeys();
  return keys.ipKey && keys.weatherKey;
}

// 城市相关
export function getLastCity() {
  return getStorage(STORAGE_KEYS.LAST_CITY);
}

export function saveCity(city) {
  setStorage(STORAGE_KEYS.LAST_CITY, city);
}

export { STORAGE_KEYS };
