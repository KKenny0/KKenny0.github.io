export function localPeriod(date) {
  const hour = date.getHours();
  if (hour < 5 || hour >= 19) return "night";
  if (hour < 9) return "dawn";
  if (hour < 17) return "day";
  return "dusk";
}

// 每行从当地零点开始，每两小时一个场景。雨后紧接降雨，刷新时沿用同一段天气。
const coastalDays = [
  ["clear", "clouds", "mist", "mist", "clouds", "clear", "clear", "clouds", "clear", "clouds", "rain", "after"],
  ["clouds", "clear", "mist", "clouds", "clear", "clouds", "rain", "after", "clear", "clear", "clouds", "clear"],
  ["clear", "clouds", "rain", "after", "clear", "clear", "clouds", "clear", "clouds", "clear", "clear", "clouds"],
];

export function coastalWeather(date) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  const index = (day % coastalDays.length + coastalDays.length) % coastalDays.length;
  return coastalDays[index][Math.floor(date.getHours() / 2)];
}

const rainCodes = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 97, 99]);

function weatherScene({ current, hourly }) {
  const code = current?.weather_code;
  if (rainCodes.has(code)) {
    return {
      scene: "rain",
      label: code >= 95 ? "雷雨" : "降雨",
      labelKey: code >= 95 ? "thunder" : "rain",
    };
  }
  if (code === 45 || code === 48) return { scene: "mist", label: "雾天", labelKey: "fog" };
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return { scene: "clouds", label: "降雪", labelKey: "snow" };
  }
  if (![0, 1, 2, 3].includes(code)) throw new Error("天气数据暂不可用");
  const recentRain = hourly?.time?.some((time, index) =>
    time <= current.time && current.time - time < 7200 && rainCodes.has(hourly.weather_code?.[index]),
  );
  if (recentRain) return { scene: "after", label: "雨后", labelKey: "after" };
  if (code < 2) return { scene: "clear", label: "晴天", labelKey: "clear" };
  return {
    scene: "clouds",
    label: code === 2 ? "多云" : "阴天",
    labelKey: code === 2 ? "partlyCloudy" : "overcast",
  };
}

export async function locationPermission() {
  try {
    return await navigator.permissions.query({ name: "geolocation" });
  } catch {
    return null;
  }
}

export function approximatePosition() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({
        latitude: coords.latitude.toFixed(1),
        longitude: coords.longitude.toFixed(1),
      }),
      reject,
      { enableHighAccuracy: false, maximumAge: 900_000, timeout: 10_000 },
    );
  });
}

export async function localWeather(position, signal) {
  const query = new URLSearchParams({
    latitude: position.latitude,
    longitude: position.longitude,
    current: "weather_code",
    hourly: "weather_code",
    past_hours: "1",
    forecast_hours: "1",
    timeformat: "unixtime",
  });
  const response = await fetch("https://api.open-meteo.com/v1/forecast?" + query, {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    cache: "no-store",
  });
  if (!response.ok) throw new Error("天气服务暂不可用");
  return weatherScene(await response.json());
}
