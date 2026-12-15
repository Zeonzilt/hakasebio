import { useCallback, useEffect, useState } from 'react';
import { animate } from 'animejs';
import {
  Sun, Moon, Cloud, CloudSun, CloudMoon, CloudDrizzle, CloudRain, CloudSnow, CloudLightning, CloudFog,
  type LucideIcon,
} from 'lucide-react';

/* ========= EDIT THESE ========= */
const WEATHER = { name: 'BANDUNG', lat: -6.9175, lon: 107.6191, tz: 'Asia/Jakarta', tzLabel: 'WIB' };
const COUNTER_BASE = 'https://countapi.mileshilliard.com/api/v1'; // free, no key, keys are PUBLIC
const COUNTER_KEY = 'hakaseshiro-site-visits'; // keep this unique to your site
/* ============================== */

/* -------------------- WEATHER (Open-Meteo, no API key) -------------------- */
interface Wx { temp: number; feels: number; humidity: number; wind: number; code: number; isDay: boolean }
const WX_CACHE = 'hk_weather_v1';
const WX_TTL = 15 * 60 * 1000;
let wxMemo: { at: number; data: Wx } | null = null;

async function fetchWeather(signal?: AbortSignal): Promise<Wx> {
  const now = Date.now();
  if (wxMemo && now - wxMemo.at < WX_TTL) return wxMemo.data;
  try {
    const raw = localStorage.getItem(WX_CACHE);
    if (raw) {
      const c = JSON.parse(raw) as { at: number; data: Wx };
      if (now - c.at < WX_TTL) { wxMemo = c; return c.data; }
    }
  } catch { /* storage unavailable, ignore */ }

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${WEATHER.lat}&longitude=${WEATHER.lon}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&timezone=auto`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('weather http ' + res.status);
  const j = await res.json();
  const c = j.current;
  const data: Wx = {
    temp: Math.round(c.temperature_2m),
    feels: Math.round(c.apparent_temperature),
    humidity: Math.round(c.relative_humidity_2m),
    wind: Math.round(c.wind_speed_10m),
    code: c.weather_code,
    isDay: c.is_day === 1,
  };
  wxMemo = { at: now, data };
  try { localStorage.setItem(WX_CACHE, JSON.stringify(wxMemo)); } catch { /* ignore */ }
  return data;
}

// WMO weather codes → label + icon
function describe(code: number, isDay: boolean): { label: string; Icon: LucideIcon } {
  if (code === 0) return { label: 'CLEAR', Icon: isDay ? Sun : Moon };
  if (code === 1) return { label: 'MOSTLY CLEAR', Icon: isDay ? CloudSun : CloudMoon };
  if (code === 2) return { label: 'PARTLY CLOUDY', Icon: isDay ? CloudSun : CloudMoon };
  if (code === 3) return { label: 'OVERCAST', Icon: Cloud };
  if (code === 45 || code === 48) return { label: 'FOG', Icon: CloudFog };
  if (code >= 51 && code <= 57) return { label: 'DRIZZLE', Icon: CloudDrizzle };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { label: 'RAIN', Icon: CloudRain };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { label: 'SNOW', Icon: CloudSnow };
  if (code >= 95) return { label: 'THUNDERSTORM', Icon: CloudLightning };
  return { label: 'UNKNOWN', Icon: Cloud };
}

function useClock(tz: string) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz, weekday: 'short', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(now);
  const g = (t: string) => parts.find(p => p.type === t)?.value ?? '';
  return { weekday: g('weekday').toUpperCase(), date: `${g('month')}/${g('day')}`, time: `${g('hour')}:${g('minute')}` };
}

function WeatherCard() {
  const [wx, setWx] = useState<Wx | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const clock = useClock(WEATHER.tz);

  const load = useCallback(() => {
    const ctrl = new AbortController();
    setState('loading');
    fetchWeather(ctrl.signal)
      .then(d => { setWx(d); setState('ok'); })
      .catch(e => { if ((e as Error).name !== 'AbortError') setState('error'); });
    return () => ctrl.abort();
  }, []);

  useEffect(() => load(), [load]);

  const d = wx ? describe(wx.code, wx.isDay) : null;

  return (
    <div className="p3-card p3-wx">
      <div className="p3-wx__top">
        <span className="p3-kicker">{WEATHER.name} // WEATHER</span>
        <span className="p3-wx__clock">{clock.date} <b>{clock.weekday}</b> {clock.time} {WEATHER.tzLabel}</span>
      </div>

      {state === 'ok' && wx && d && (
        <div className="p3-wx__main">
          <div className="p3-wx__icon" aria-hidden="true"><d.Icon size={44} strokeWidth={2.2} /></div>
          <div>
            <div className="p3-wx__temp" aria-label={`${wx.temp} degrees Celsius`}>{wx.temp}<small>°C</small></div>
            <div className="p3-wx__cond">{d.label}</div>
          </div>
          <dl className="p3-wx__meta">
            <div><dt>FEELS</dt><dd>{wx.feels}°</dd></div>
            <div><dt>HUMID</dt><dd>{wx.humidity}%</dd></div>
            <div><dt>WIND</dt><dd>{wx.wind} km/h</dd></div>
          </dl>
        </div>
      )}
      {state === 'loading' && <div className="p3-wx__msg">SCANNING SKY…</div>}
      {state === 'error' && (
        <div className="p3-wx__msg">
          WEATHER OFFLINE <button className="p3-chipbtn" onClick={load}>RETRY</button>
        </div>
      )}
    </div>
  );
}

/* -------------------- VISITOR COUNTER -------------------- */
const VISIT_DAY = 'hk_visit_day';
let visitPromise: Promise<number | null> | null = null;

// Counts once per browser per day; later loads only read the number.
function getVisits(): Promise<number | null> {
  if (visitPromise) return visitPromise;
  const today = new Date().toISOString().slice(0, 10);
  let counted = false;
  try { counted = localStorage.getItem(VISIT_DAY) === today; } catch { /* ignore */ }
  try { if (!counted) localStorage.setItem(VISIT_DAY, today); } catch { /* ignore */ }

  const request = (kind: 'hit' | 'get') =>
    fetch(`${COUNTER_BASE}/${kind}/${COUNTER_KEY}`)
      .then(r => { if (!r.ok) throw new Error('counter http ' + r.status); return r.json(); })
      .then(j => Number(j.value))
      .then(n => { if (!Number.isFinite(n)) throw new Error('bad value'); return n; });

  visitPromise = request(counted ? 'get' : 'hit').catch(() => {
    if (!counted) { try { localStorage.removeItem(VISIT_DAY); } catch { /* ignore */ } }
    visitPromise = null; // allow retry on next mount
    return null;
  });
  return visitPromise;
}

function VisitorCard() {
  const [total, setTotal] = useState<number | null | undefined>(undefined); // undefined = loading
  const [shown, setShown] = useState(0);

  useEffect(() => {
    let alive = true;
    getVisits().then(n => { if (alive) setTotal(n); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!total) return;
    const o = { v: 0 };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setShown(total); return; }
    const a = animate(o, { v: total, duration: 1400, ease: 'outExpo', onUpdate: () => setShown(Math.round(o.v)) });
    return () => { a.pause(); };
  }, [total]);

  const digits = String(total ? shown : 0).padStart(6, '0').split('');

  return (
    <div className="p3-card p3-visits">
      <div className="p3-kicker">SYSTEM // VISITORS</div>
      {total === undefined && <div className="p3-wx__msg">COUNTING…</div>}
      {total === null && <div className="p3-wx__msg">COUNTER OFFLINE</div>}
      {typeof total === 'number' && (
        <div className="p3-odo" role="img" aria-label={`${total} total visits`}>
          {digits.map((c, i) => <span className="p3-odo__d" key={i}>{c}</span>)}
        </div>
      )}
      <div className="p3-visits__label">TOTAL VISITS</div>
    </div>
  );
}

export default function StatusPanel() {
  return (
    <div className="p3-status">
      <WeatherCard />
      <VisitorCard />
    </div>
  );
}
