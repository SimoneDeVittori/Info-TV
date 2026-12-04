const endpoint = 'https://unilabs-traffic-service.keengrove16.chatgpt.site/api/weather';

export function observeWeather(receive) {
  let active = true;
  const pending = new Map();
  async function refresh(scope) {
    if (document.hidden || pending.has(scope)) return;
    const controller = new AbortController();
    pending.set(scope, controller);
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(endpoint + scope, {signal:controller.signal, cache:'no-store', credentials:'omit'});
      if (!response.ok) return;
      const data = await response.json();
      if (active) receive(data);
    } catch {
      // A later poll retries. The dashboard retains the last usable readings.
    } finally {
      clearTimeout(timer);
      pending.delete(scope);
    }
  }
  const local = () => refresh('');
  const map = () => refresh('?scope=map');
  const resume = () => { local(); map(); };
  resume();
  const localTimer = setInterval(local, 180000);
  const mapTimer = setInterval(map, 900000);
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('online', resume);
  return () => {
    active = false;
    clearInterval(localTimer);
    clearInterval(mapTimer);
    for (const controller of pending.values()) controller.abort();
    document.removeEventListener('visibilitychange', resume);
    window.removeEventListener('online', resume);
  };
}

export function selectWeather(snapshot, live) {
  const result = {...snapshot};
  const current = live.weather?.current;
  if (Number.isFinite(current?.temperature) && Number.isFinite(current.time) && live.weather.forecast?.length &&
      current.time >= (snapshot.weather?.current?.time || 0)) {
    result.weather = live.weather;
    result.weatherError = false;
  }
  if (live.week?.days?.length && live.week.hourly?.length &&
      (!snapshot.week || Date.parse(live.week.updatedAt) >= Date.parse(snapshot.week.updatedAt))) {
    result.week = live.week;
    result.weekError = false;
  }
  if (live.swissWeather?.cities?.length && live.swissWeather.version >= (snapshot.swissWeather?.version || '')) {
    result.swissWeather = live.swissWeather;
    result.swissWeatherError = false;
  }
  return result;
}
