import { getStoredKeys, setStoredKeys, hasApiKeys, getLastCity, saveCity } from '../utils/storage.js';

const BASE_URLS = {
  ip: 'https://apis.juhe.cn/ip/ipNewV3',
  weather: 'https://apis.juhe.cn/simpleWeather/query',
  life: 'https://apis.juhe.cn/simpleWeather/life'
};

// 重新导出存储相关函数
export { getStoredKeys, setStoredKeys, hasApiKeys, getLastCity, saveCity };

async function request(url, params = {}) {
  const queryString = Object.entries(params)
    .map(([key, value]) => `${key}=${value}`)
    .join('&');
  const fullUrl = `${url}?${queryString}`;

  try {
    const response = await fetch(fullUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('API 请求失败:', error);
    throw error;
  }
}

async function getCurrentIP() {
  const ipApis = [
    'https://api.ipify.org?format=json',
    'https://httpbin.org/ip',
    'https://api64.ipify.org?format=json'
  ];

  for (const api of ipApis) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const response = await fetch(api, { signal: controller.signal });
      clearTimeout(timeoutId);

      const data = await response.json();

      if (api.includes('httpbin')) {
        return data.origin;
      }
      return data.ip;
    } catch (e) {
      console.log(`IP API ${api} 失败:`, e.message);
      continue;
    }
  }

  throw new Error('所有IP获取接口都失败了');
}

export async function getCityByIP(ip = '') {
  const { ipKey } = getStoredKeys();
  if (!ipKey) {
    throw new Error('请先配置 IP 查询 API Key');
  }

  const params = {
    key: ipKey,
    ip: ip
  };
  return request(BASE_URLS.ip, params);
}

export async function getWeather(city) {
  const { weatherKey } = getStoredKeys();
  if (!weatherKey) {
    throw new Error('请先配置天气查询 API Key');
  }

  const params = {
    key: weatherKey,
    city: city
  };
  return request(BASE_URLS.weather, params);
}

export async function getLifeIndex(city) {
  const { weatherKey } = getStoredKeys();
  if (!weatherKey) {
    throw new Error('请先配置天气查询 API Key');
  }

  const params = {
    key: weatherKey,
    city: city
  };
  return request(BASE_URLS.life, params);
}

export async function getCurrentCityWeather() {
  try {
    const currentIP = await getCurrentIP();
    console.log('当前IP:', currentIP);

    const ipRes = await getCityByIP(currentIP);
    console.log('IP查询结果:', ipRes);

    if (ipRes.error_code !== 0) {
      throw new Error(ipRes.reason || `获取城市失败: ${ipRes.error_code}`);
    }

    if (!ipRes.result) {
      throw new Error('IP接口返回结果为空');
    }

    const city = ipRes.result.City;
    console.log('获取到的城市:', city);

    if (!city) {
      console.log('完整返回结果:', JSON.stringify(ipRes.result));
      throw new Error('无法获取当前城市');
    }

    // 保存成功定位的城市
    saveCity(city);

    const [weatherRes, lifeRes] = await Promise.all([
      getWeather(city),
      getLifeIndex(city)
    ]);

    console.log('天气结果:', weatherRes);
    console.log('生活指数结果:', lifeRes);

    return {
      city: city,
      ipInfo: ipRes.result,
      weather: weatherRes.result,
      lifeIndex: lifeRes.result
    };
  } catch (error) {
    console.error('获取天气失败:', error);
    throw error;
  }
}
