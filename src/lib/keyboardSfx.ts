import { AppSettings } from '../types';

export interface BuiltinSfxPack {
  id: string;
  name: string;
  badge: string;
  feel: string;
  description: string;
  accent: string;
}

export interface OnlineSfxCatalogItem {
  id: string;
  name: string;
  category: 'Thocky' | 'Clicky' | 'Tactile' | 'Linear';
  description: string;
  sizeLabel: string;
  folderUrl: string;
  accent: string;
}

interface RawPackConfig {
  id?: string;
  name?: string;
  key_define_type?: 'single' | 'multi' | 'multiple';
  sound?: string;
  audio_file?: string;
  defines?: Record<string, string | [number, number] | null>;
  definitions?: Record<string, { timing?: number[][] }>;
}

export interface CachedOnlinePack {
  id: string;
  name: string;
  category: string;
  baseUrl: string;
  config: RawPackConfig;
  installedAt: string;
  custom?: boolean;
}

export const BUILTIN_SFX_PACKS: BuiltinSfxPack[] = [
  {
    id: 'none',
    name: 'No Sound (Silent)',
    badge: 'Muted',
    feel: '0 dB • Silent',
    description: 'Completely disable click & keystroke sounds everywhere.',
    accent: '#64748B',
  },
  {
    id: 'thocky',
    name: 'Thocky (Milky Yellow)',
    badge: 'Thocky',
    feel: 'Linear • Deep',
    description: 'Deep PE-foam & PBT bottom-out thock with warm bass body.',
    accent: '#F59E0B',
  },
  {
    id: 'cherry-mx-blue',
    name: 'Cherry MX Blue',
    badge: 'Clicky',
    feel: 'Click Jacket • 60g',
    description: 'Crisp dual-stage click-jacket snap and distinct high clack.',
    accent: '#3B82F6',
  },
  {
    id: 'cherry-mx-brown',
    name: 'Cherry MX Brown',
    badge: 'Tactile',
    feel: 'Soft Tactile • 55g',
    description: 'Clean office tactile bump with balanced, non-intrusive bottom-out.',
    accent: '#A855F7',
  },
  {
    id: 'cherry-mx-red',
    name: 'Cherry MX Red',
    badge: 'Linear',
    feel: 'Light Linear • 45g',
    description: 'Fast feather-light linear stem hit with crisp short decay.',
    accent: '#EF4444',
  },
  {
    id: 'holy-panda',
    name: 'Holy Panda (Lubed)',
    badge: 'Poppy Thock',
    feel: 'Long Pole • 67g',
    description: 'Round marble POM stem bounce with pronounced mid-range pop.',
    accent: '#EC4899',
  },
  {
    id: 'typewriter',
    name: 'Classic Typewriter',
    badge: 'Retro',
    feel: 'Mechanical • Clack',
    description: 'Crisp metallic strike hammer clack with carriage chime on Enter.',
    accent: '#10B981',
  },
];

// All URLs verified directly against sahaj-b/wayvibes repository (CORS * enabled)
export const ONLINE_SFX_CATALOG: OnlineSfxCatalogItem[] = [
  {
    id: 'online:banana-split-lubed',
    name: 'Banana Split (Lubed)',
    category: 'Thocky',
    description: 'Real Krytox-lubed linear thock — ultra-fast download & deep smooth tone.',
    sizeLabel: '220 KB',
    folderUrl: 'https://raw.githubusercontent.com/sahaj-b/wayvibes/main/soundpacks/banana%20split%20lubed',
    accent: '#FACC15',
  },
  {
    id: 'online:creams',
    name: 'NovelKeys Cream',
    category: 'Thocky',
    description: 'Signature full-POM self-lubricating switches with clean rounded thock.',
    sizeLabel: '1.1 MB',
    folderUrl: 'https://raw.githubusercontent.com/sahaj-b/wayvibes/main/soundpacks/Creams',
    accent: '#F59E0B',
  },
  {
    id: 'online:topre-purple-hybrid-pbt',
    name: 'Topre Purple Hybrid (PBT)',
    category: 'Thocky',
    description: 'Real electrostatic capacitive silenced domes with authentic Numpad keys.',
    sizeLabel: '8.4 MB',
    folderUrl: 'https://raw.githubusercontent.com/sahaj-b/wayvibes/main/soundpacks/topre-purple-hybrid-pbt',
    accent: '#A855F7',
  },
  {
    id: 'online:cherrymx-blue-pbt',
    name: 'Cherry MX Blue (PBT)',
    category: 'Clicky',
    description: 'Authentic recorded Cherry MX Blue switches on thick PBT keycaps.',
    sizeLabel: '8.9 MB',
    folderUrl: 'https://raw.githubusercontent.com/sahaj-b/wayvibes/main/soundpacks/cherrymx-blue-pbt',
    accent: '#3B82F6',
  },
  {
    id: 'online:cherrymx-brown-pbt',
    name: 'Cherry MX Brown (PBT)',
    category: 'Tactile',
    description: 'Authentic recorded Cherry MX Brown tactile switches with full Numpad set.',
    sizeLabel: '6.8 MB',
    folderUrl: 'https://raw.githubusercontent.com/sahaj-b/wayvibes/main/soundpacks/cherrymx-brown-pbt',
    accent: '#8B5CF6',
  },
  {
    id: 'online:cherrymx-red-abs',
    name: 'Cherry MX Red (ABS)',
    category: 'Linear',
    description: 'Real recorded light Cherry MX Red switches on classic ABS caps.',
    sizeLabel: '8.1 MB',
    folderUrl: 'https://raw.githubusercontent.com/sahaj-b/wayvibes/main/soundpacks/cherrymx-red-abs',
    accent: '#EF4444',
  },
  {
    id: 'online:cherrymx-black-pbt',
    name: 'Cherry MX Black (PBT)',
    category: 'Linear',
    description: 'Heavy linear bottom-out recording with sturdy PBT housing resonance.',
    sizeLabel: '7.2 MB',
    folderUrl: 'https://raw.githubusercontent.com/sahaj-b/wayvibes/main/soundpacks/cherrymx-black-pbt',
    accent: '#64748B',
  },
  {
    id: 'online:boxjade',
    name: 'Kailh Box Jade',
    category: 'Clicky',
    description: 'Ultra-snappy thick click-bar switches — louder, sharper than MX Blue.',
    sizeLabel: '476 KB',
    folderUrl: 'https://raw.githubusercontent.com/sahaj-b/wayvibes/main/soundpacks/boxjade',
    accent: '#10B981',
  },
  {
    id: 'online:akko-lavender-purples',
    name: 'Akko Lavender Purple',
    category: 'Tactile',
    description: 'Light early tactile bump with clean polycarb clack — compact pack.',
    sizeLabel: '220 KB',
    folderUrl: 'https://raw.githubusercontent.com/sahaj-b/wayvibes/main/soundpacks/akko_lavender_purples',
    accent: '#C084FC',
  },
  {
    id: 'online:mx-speed-silver',
    name: 'Cherry MX Speed Silver',
    category: 'Linear',
    description: 'Fast 1.2mm actuation gaming linear recording — instant compact download.',
    sizeLabel: '225 KB',
    folderUrl: 'https://raw.githubusercontent.com/sahaj-b/wayvibes/main/soundpacks/mx-speed-silver',
    accent: '#94A3B8',
  },
  {
    id: 'online:eg-oreo',
    name: 'Everglide Oreo',
    category: 'Tactile',
    description: 'Poppy medium tactile switches sampled across every key including Numpad.',
    sizeLabel: '4.8 MB',
    folderUrl: 'https://raw.githubusercontent.com/sahaj-b/wayvibes/main/soundpacks/eg-oreo',
    accent: '#38BDF8',
  },
  {
    id: 'online:nk-cream',
    name: 'NK Cream (Studio)',
    category: 'Thocky',
    description: 'Individual studio key recordings sorted across alphanumeric rows.',
    sizeLabel: '1.3 MB',
    folderUrl: 'https://raw.githubusercontent.com/sahaj-b/wayvibes/main/soundpacks/nk-cream',
    accent: '#FB923C',
  },
];

const PACK_META_STORAGE_KEY = 'numdeck-sfx-packs-v1';
const DB_NAME = 'numdeck-sfx-db';
const DB_STORE = 'audio-files';

let sharedAudioCtx: AudioContext | null = null;
let masterCompressor: DynamicsCompressorNode | null = null;
let sharedNoiseBuffer: AudioBuffer | null = null;

// Cache decoded AudioBuffer per `${packId}::${fileName}`
const decodedBufferCache = new Map<string, AudioBuffer>();
// Cache pending decodes to avoid duplicating work on rapid clicks
const pendingBufferPromises = new Map<string, Promise<AudioBuffer | null>>();

function getAudioEngine(): { ctx: AudioContext; out: AudioNode; noise: AudioBuffer } | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
    masterCompressor = sharedAudioCtx.createDynamicsCompressor();
    masterCompressor.threshold.setValueAtTime(-14, sharedAudioCtx.currentTime);
    masterCompressor.knee.setValueAtTime(12, sharedAudioCtx.currentTime);
    masterCompressor.ratio.setValueAtTime(4, sharedAudioCtx.currentTime);
    masterCompressor.attack.setValueAtTime(0.002, sharedAudioCtx.currentTime);
    masterCompressor.release.setValueAtTime(0.12, sharedAudioCtx.currentTime);
    masterCompressor.connect(sharedAudioCtx.destination);
  }

  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }

  if (!sharedNoiseBuffer) {
    const length = Math.floor(sharedAudioCtx.sampleRate * 0.14);
    const buf = sharedAudioCtx.createBuffer(1, length, sharedAudioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    sharedNoiseBuffer = buf;
  }

  return {
    ctx: sharedAudioCtx,
    out: masterCompressor || sharedAudioCtx.destination,
    noise: sharedNoiseBuffer,
  };
}

// ---------- IndexedDB persistence for downloaded packs ----------

function openSfxDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

async function idbPutBytes(key: string, data: ArrayBuffer): Promise<void> {
  const db = await openSfxDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).put(data, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

async function idbGetBytes(key: string): Promise<ArrayBuffer | null> {
  const db = await openSfxDb();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(DB_STORE, 'readonly');
    const req = tx.objectStore(DB_STORE).get(key);
    req.onsuccess = () => resolve((req.result as ArrayBuffer | undefined) || null);
    req.onerror = () => resolve(null);
  });
}

async function idbDeletePrefix(prefix: string): Promise<void> {
  const db = await openSfxDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(DB_STORE, 'readwrite');
    const store = tx.objectStore(DB_STORE);
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      if (typeof cursor.key === 'string' && cursor.key.startsWith(prefix)) {
        cursor.delete();
      }
      cursor.continue();
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export function getCachedOnlinePacks(): CachedOnlinePack[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PACK_META_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCachedOnlinePacks(packs: CachedOnlinePack[]): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(PACK_META_STORAGE_KEY, JSON.stringify(packs));
}

export async function removeCachedOnlinePack(packId: string): Promise<void> {
  const remaining = getCachedOnlinePacks().filter((p) => p.id !== packId);
  saveCachedOnlinePacks(remaining);
  for (const key of Array.from(decodedBufferCache.keys())) {
    if (key.startsWith(`${packId}::`)) {
      decodedBufferCache.delete(key);
    }
  }
  await idbDeletePrefix(`${packId}::`);
}

function normalizePackBaseUrl(inputUrl: string): string {
  let clean = inputUrl.trim();
  // Convert github.com/<owner>/<repo>/tree/<branch>/<dir> -> raw.githubusercontent.com/<owner>/<repo>/<branch>/<dir>
  const ghTreeMatch = clean.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/tree\/([^/]+)\/(.+)$/i);
  if (ghTreeMatch) {
    clean = `https://raw.githubusercontent.com/${ghTreeMatch[1]}/${ghTreeMatch[2]}/${ghTreeMatch[3]}/${ghTreeMatch[4]}`;
  }
  const ghBlobMatch = clean.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/i);
  if (ghBlobMatch) {
    clean = `https://raw.githubusercontent.com/${ghBlobMatch[1]}/${ghBlobMatch[2]}/${ghBlobMatch[3]}/${ghBlobMatch[4]}`;
  }
  if (clean.endsWith('/config.json')) {
    clean = clean.slice(0, -'/config.json'.length);
  }
  return clean.replace(/\/+$/, '');
}

async function fetchPackAudioFile(
  packId: string,
  baseUrl: string,
  fileName: string,
  ctx?: AudioContext
): Promise<AudioBuffer | null> {
  const cacheKey = `${packId}::${fileName}`;
  const existing = decodedBufferCache.get(cacheKey);
  if (existing) return existing;

  const inflight = pendingBufferPromises.get(cacheKey);
  if (inflight) return inflight;

  const task = (async (): Promise<AudioBuffer | null> => {
    try {
      let bytes = await idbGetBytes(cacheKey);
      if (!bytes) {
        const fileUrl = `${baseUrl}/${encodeURI(fileName)}`;
        const resp = await fetch(fileUrl);
        if (!resp.ok) return null;
        bytes = await resp.arrayBuffer();
        await idbPutBytes(cacheKey, bytes);
      }

      const targetCtx = ctx || getAudioEngine()?.ctx;
      if (!targetCtx) return null;
      // slice(0) preserves detached buffer safety across repeat decode calls
      const decoded = await targetCtx.decodeAudioData(bytes.slice(0));
      decodedBufferCache.set(cacheKey, decoded);
      return decoded;
    } catch {
      return null;
    } finally {
      pendingBufferPromises.delete(cacheKey);
    }
  })();

  pendingBufferPromises.set(cacheKey, task);
  return task;
}

export async function downloadOnlinePack(
  item: OnlineSfxCatalogItem,
  onProgress?: (pct: number) => void
): Promise<CachedOnlinePack> {
  const baseUrl = normalizePackBaseUrl(item.folderUrl);
  onProgress?.(8);
  const cfgResp = await fetch(`${baseUrl}/config.json`);
  if (!cfgResp.ok) {
    throw new Error(`Could not fetch config.json (${cfgResp.status})`);
  }
  const config = (await cfgResp.json()) as RawPackConfig;
  onProgress?.(20);

  // Collect all unique audio filenames referenced by config
  const filesToFetch: string[] = [];
  if (config.definitions) {
    const primary = config.audio_file || config.sound || 'sound.wav';
    filesToFetch.push(primary);
  } else if (config.defines) {
    if (config.key_define_type === 'single') {
      filesToFetch.push(config.sound || config.audio_file || 'sound.ogg');
    } else {
      const uniqueNames = new Set<string>();
      for (const val of Object.values(config.defines)) {
        if (typeof val === 'string' && val.trim()) {
          uniqueNames.add(val.trim());
        }
      }
      filesToFetch.push(...Array.from(uniqueNames));
    }
  } else if (config.audio_file || config.sound) {
    filesToFetch.push(config.audio_file || config.sound || 'sound.wav');
  }

  if (filesToFetch.length === 0) {
    throw new Error('Sound pack config contains no valid audio references.');
  }

  const engine = getAudioEngine();
  let completed = 0;
  const concurrency = 6;
  for (let i = 0; i < filesToFetch.length; i += concurrency) {
    const batch = filesToFetch.slice(i, i + concurrency);
    await Promise.all(
      batch.map(async (fileName) => {
        await fetchPackAudioFile(item.id, baseUrl, fileName, engine?.ctx);
        completed++;
        onProgress?.(20 + Math.round((completed / filesToFetch.length) * 80));
      })
    );
  }

  const cached: CachedOnlinePack = {
    id: item.id,
    name: item.name || config.name || 'Downloaded Pack',
    category: item.category,
    baseUrl,
    config,
    installedAt: new Date().toISOString(),
  };

  const existing = getCachedOnlinePacks().filter((p) => p.id !== cached.id);
  saveCachedOnlinePacks([cached, ...existing]);
  onProgress?.(100);
  return cached;
}

export async function importCustomOnlinePack(
  rawUrl: string,
  onProgress?: (pct: number) => void
): Promise<CachedOnlinePack> {
  const baseUrl = normalizePackBaseUrl(rawUrl);
  const cfgResp = await fetch(`${baseUrl}/config.json`);
  if (!cfgResp.ok) {
    throw new Error(`Could not find config.json at URL (${cfgResp.status})`);
  }
  const config = (await cfgResp.json()) as RawPackConfig;
  const slug = (config.id || baseUrl.split('/').pop() || Date.now().toString())
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-');
  const item: OnlineSfxCatalogItem = {
    id: `online:custom-${slug}`,
    name: config.name || 'Custom Mechanical Pack',
    category: 'Thocky',
    description: `Imported from ${baseUrl}`,
    sizeLabel: 'Custom URL',
    folderUrl: baseUrl,
    accent: '#38BDF8',
  };
  const installed = await downloadOnlinePack(item, onProgress);
  installed.custom = true;
  const list = getCachedOnlinePacks().map((p) => (p.id === installed.id ? installed : p));
  saveCachedOnlinePacks(list);
  return installed;
}

// ---------- Built-in Web Audio Switch Synthesizer ----------

interface SwitchSynthSpec {
  bodyStartHz: number;
  bodyEndHz: number;
  bodyDur: number;
  bodyGain: number;
  bodyWave: OscillatorType;
  noiseCenterHz: number;
  noiseQ: number;
  noiseDur: number;
  noiseGain: number;
  clickHz?: number;
  clickGain?: number;
  upstrokeGain: number;
}

const SWITCH_SPECS: Record<string, SwitchSynthSpec> = {
  thocky: {
    bodyStartHz: 195,
    bodyEndHz: 78,
    bodyDur: 0.042,
    bodyGain: 0.85,
    bodyWave: 'triangle',
    noiseCenterHz: 620,
    noiseQ: 1.5,
    noiseDur: 0.032,
    noiseGain: 0.52,
    upstrokeGain: 0.28,
  },
  'cherry-mx-blue': {
    bodyStartHz: 420,
    bodyEndHz: 155,
    bodyDur: 0.024,
    bodyGain: 0.45,
    bodyWave: 'triangle',
    noiseCenterHz: 3150,
    noiseQ: 2.6,
    noiseDur: 0.022,
    noiseGain: 0.88,
    clickHz: 2450,
    clickGain: 0.55,
    upstrokeGain: 0.38,
  },
  'cherry-mx-brown': {
    bodyStartHz: 300,
    bodyEndHz: 118,
    bodyDur: 0.028,
    bodyGain: 0.6,
    bodyWave: 'sine',
    noiseCenterHz: 1550,
    noiseQ: 1.8,
    noiseDur: 0.022,
    noiseGain: 0.48,
    clickHz: 1180,
    clickGain: 0.18,
    upstrokeGain: 0.24,
  },
  'cherry-mx-red': {
    bodyStartHz: 255,
    bodyEndHz: 105,
    bodyDur: 0.022,
    bodyGain: 0.52,
    bodyWave: 'sine',
    noiseCenterHz: 1150,
    noiseQ: 1.3,
    noiseDur: 0.018,
    noiseGain: 0.34,
    upstrokeGain: 0.18,
  },
  'holy-panda': {
    bodyStartHz: 350,
    bodyEndHz: 102,
    bodyDur: 0.036,
    bodyGain: 0.8,
    bodyWave: 'triangle',
    noiseCenterHz: 940,
    noiseQ: 2.0,
    noiseDur: 0.028,
    noiseGain: 0.58,
    clickHz: 780,
    clickGain: 0.28,
    upstrokeGain: 0.3,
  },
  typewriter: {
    bodyStartHz: 680,
    bodyEndHz: 210,
    bodyDur: 0.03,
    bodyGain: 0.58,
    bodyWave: 'square',
    noiseCenterHz: 2650,
    noiseQ: 2.2,
    noiseDur: 0.032,
    noiseGain: 0.72,
    clickHz: 1820,
    clickGain: 0.42,
    upstrokeGain: 0.16,
  },
};

function getKeyScaleFactor(keyId?: string): { freqScale: number; isEnter: boolean } {
  const isEnter = keyId === 'numpad_enter' || keyId === 'numpad_plus' || keyId === 'numpad_0';
  const base = isEnter ? 0.87 : 1.0;
  // Subtle organic +/-3.5% jitter so repeated taps sound like distinct physical switches
  const jitter = 0.965 + Math.random() * 0.07;
  return { freqScale: base * jitter, isEnter };
}

function playSynthSwitch(packId: string, volume01: number, pitchSemitones: number, keyId?: string): void {
  const engine = getAudioEngine();
  if (!engine) return;
  const spec = SWITCH_SPECS[packId] || SWITCH_SPECS.thocky;
  const { ctx, out, noise } = engine;
  const now = ctx.currentTime;
  const pitchMul = Math.pow(2, pitchSemitones / 12);
  const { freqScale, isEnter } = getKeyScaleFactor(keyId);
  const mul = pitchMul * freqScale;

  // Perceptual loudness shaping so low volume stays crisp instead of vanishing abruptly
  const masterLevel = Math.pow(Math.max(0, Math.min(1, volume01)), 1.35) * 0.52;

  // 1. Bottom-out housing resonance
  const bodyOsc = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  bodyOsc.type = spec.bodyWave;
  bodyOsc.frequency.setValueAtTime(spec.bodyStartHz * mul, now);
  bodyOsc.frequency.exponentialRampToValueAtTime(Math.max(35, spec.bodyEndHz * mul), now + spec.bodyDur);
  bodyGain.gain.setValueAtTime(Math.max(0.001, masterLevel * spec.bodyGain), now);
  bodyGain.gain.exponentialRampToValueAtTime(0.0005, now + spec.bodyDur + 0.012);
  bodyOsc.connect(bodyGain);
  bodyGain.connect(out);
  bodyOsc.start(now);
  bodyOsc.stop(now + spec.bodyDur + 0.015);

  // 2. Bandpass-filtered stem impact / click transient
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(Math.min(14000, spec.noiseCenterHz * mul), now);
  filter.Q.setValueAtTime(spec.noiseQ, now);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(Math.max(0.001, masterLevel * spec.noiseGain), now);
  nGain.gain.exponentialRampToValueAtTime(0.0005, now + spec.noiseDur);

  noiseSrc.connect(filter);
  filter.connect(nGain);
  nGain.connect(out);
  noiseSrc.start(now, Math.random() * 0.03, spec.noiseDur + 0.01);

  // 3. Optional secondary click-jacket ping (MX Blue / Tactile / Typewriter)
  if (spec.clickHz && spec.clickGain) {
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(spec.clickHz * mul, now + 0.003);
    clickOsc.frequency.exponentialRampToValueAtTime(spec.clickHz * 0.55 * mul, now + 0.018);
    clickGain.gain.setValueAtTime(0.0001, now);
    clickGain.gain.linearRampToValueAtTime(masterLevel * spec.clickGain, now + 0.004);
    clickGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.02);
    clickOsc.connect(clickGain);
    clickGain.connect(out);
    clickOsc.start(now + 0.002);
    clickOsc.stop(now + 0.022);
  }

  // 4. Optional typewriter carriage bell on Enter
  if (packId === 'typewriter' && isEnter) {
    const bell = ctx.createOscillator();
    const bellGain = ctx.createGain();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(2780 * pitchMul, now + 0.01);
    bellGain.gain.setValueAtTime(masterLevel * 0.25, now + 0.01);
    bellGain.gain.exponentialRampToValueAtTime(0.0004, now + 0.28);
    bell.connect(bellGain);
    bellGain.connect(out);
    bell.start(now + 0.01);
    bell.stop(now + 0.3);
  }

  // 5. Subtle switch upstroke return sound ~55ms later
  if (spec.upstrokeGain > 0.05) {
    const upAt = now + 0.055;
    const upSrc = ctx.createBufferSource();
    upSrc.buffer = noise;
    const upFilter = ctx.createBiquadFilter();
    upFilter.type = 'bandpass';
    upFilter.frequency.setValueAtTime(Math.min(12000, spec.noiseCenterHz * 1.25 * mul), upAt);
    upFilter.Q.setValueAtTime(1.4, upAt);
    const upGain = ctx.createGain();
    upGain.gain.setValueAtTime(masterLevel * spec.upstrokeGain * 0.45, upAt);
    upGain.gain.exponentialRampToValueAtTime(0.0004, upAt + 0.018);
    upSrc.connect(upFilter);
    upFilter.connect(upGain);
    upGain.connect(out);
    upSrc.start(upAt, Math.random() * 0.04, 0.022);
  }
}

// ---------- Downloaded Online Pack Playback ----------

const NUMDECK_TO_WEB_CODE: Record<string, string> = {
  numpad_0: 'Numpad0',
  numpad_1: 'Numpad1',
  numpad_2: 'Numpad2',
  numpad_3: 'Numpad3',
  numpad_4: 'Numpad4',
  numpad_5: 'Numpad5',
  numpad_6: 'Numpad6',
  numpad_7: 'Numpad7',
  numpad_8: 'Numpad8',
  numpad_9: 'Numpad9',
  numpad_enter: 'NumpadEnter',
  numpad_plus: 'NumpadAdd',
  numpad_minus: 'NumpadSubtract',
  numpad_multiply: 'NumpadMultiply',
  numpad_divide: 'NumpadDivide',
  numpad_decimal: 'NumpadDecimal',
  numpad_numlock: 'NumLock',
};

const NUMDECK_TO_SCANCODE: Record<string, string> = {
  numpad_0: '82',
  numpad_1: '79',
  numpad_2: '80',
  numpad_3: '81',
  numpad_4: '75',
  numpad_5: '76',
  numpad_6: '77',
  numpad_7: '71',
  numpad_8: '72',
  numpad_9: '73',
  numpad_minus: '74',
  numpad_plus: '78',
  numpad_multiply: '55',
  numpad_divide: '53',
  numpad_decimal: '83',
  numpad_enter: '28',
  numpad_numlock: '69',
};

function playDecodedSegment(
  buffer: AudioBuffer,
  volume01: number,
  pitchSemitones: number,
  offsetSec = 0,
  durationSec?: number,
  delaySec = 0
): void {
  const engine = getAudioEngine();
  if (!engine) return;
  const { ctx, out } = engine;
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const baseRate = Math.pow(2, pitchSemitones / 12);
  const organicRate = baseRate * (0.985 + Math.random() * 0.03);
  src.playbackRate.setValueAtTime(organicRate, ctx.currentTime + delaySec);

  const gain = ctx.createGain();
  const level = Math.pow(Math.max(0, Math.min(1, volume01)), 1.25) * 0.9;
  gain.gain.setValueAtTime(level, ctx.currentTime + delaySec);

  src.connect(gain);
  gain.connect(out);

  const safeOffset = Math.max(0, Math.min(buffer.duration - 0.01, offsetSec));
  if (durationSec && durationSec > 0) {
    const safeDur = Math.max(0.012, Math.min(buffer.duration - safeOffset, durationSec));
    src.start(ctx.currentTime + delaySec, safeOffset, safeDur);
  } else {
    src.start(ctx.currentTime + delaySec, safeOffset);
  }
}

async function playCachedOnlinePack(
  pack: CachedOnlinePack,
  volume01: number,
  pitchSemitones: number,
  keyId?: string
): Promise<boolean> {
  const engine = getAudioEngine();
  if (!engine) return false;
  const { config } = pack;

  // Format A: v2 definitions (`timing: [[downStartMs, downEndMs], [upStartMs, upEndMs]]`)
  if (config.definitions) {
    const fileName = config.audio_file || config.sound || 'sound.wav';
    const buf = await fetchPackAudioFile(pack.id, pack.baseUrl, fileName, engine.ctx);
    if (!buf) return false;

    const webCode = keyId ? NUMDECK_TO_WEB_CODE[keyId] : undefined;
    const keys = Object.keys(config.definitions);
    const entry =
      (webCode && config.definitions[webCode]) ||
      config.definitions.Numpad5 ||
      config.definitions.Enter ||
      config.definitions[keys[Math.floor(Math.random() * keys.length)]];

    const timing = entry?.timing;
    if (Array.isArray(timing) && timing[0] && timing[0].length >= 2) {
      const [downStart, downEnd] = timing[0];
      const downDur = Math.max(0.025, Math.min(0.45, (downEnd - downStart) / 1000));
      playDecodedSegment(buf, volume01, pitchSemitones, downStart / 1000, downDur, 0);

      if (timing[1] && timing[1].length >= 2) {
        const [upStart, upEnd] = timing[1];
        const upDur = Math.max(0.02, Math.min(0.35, (upEnd - upStart) / 1000));
        playDecodedSegment(buf, volume01 * 0.55, pitchSemitones, upStart / 1000, upDur, 0.06);
      }
      return true;
    }
    return false;
  }

  // Format B: Mechvibes `defines` (either `'single'` sprite `[startMs, durationMs]` or per-key filename)
  if (config.defines) {
    const scanCode = keyId ? NUMDECK_TO_SCANCODE[keyId] : undefined;
    const entries = Object.entries(config.defines).filter(([, v]) => Boolean(v));
    const matched =
      (scanCode && config.defines[scanCode]) ||
      entries[Math.floor(Math.random() * Math.max(1, Math.min(18, entries.length)))]?.[1];

    if (typeof matched === 'string') {
      const buf = await fetchPackAudioFile(pack.id, pack.baseUrl, matched, engine.ctx);
      if (!buf) return false;
      playDecodedSegment(buf, volume01, pitchSemitones, 0, undefined, 0);
      return true;
    }

    if (Array.isArray(matched) && matched.length >= 2) {
      const fileName = config.sound || config.audio_file || 'sound.ogg';
      const buf = await fetchPackAudioFile(pack.id, pack.baseUrl, fileName, engine.ctx);
      if (!buf) return false;
      const [startMs, durMs] = matched;
      playDecodedSegment(buf, volume01, pitchSemitones, startMs / 1000, durMs / 1000, 0);
      return true;
    }
  }

  return false;
}

// ---------- Public Playback API ----------

export async function preloadActivePack(settings?: Partial<AppSettings>): Promise<void> {
  const packId = settings?.sfx_pack || 'thocky';
  if (!packId.startsWith('online:')) return;
  const cached = getCachedOnlinePacks().find((p) => p.id === packId);
  if (!cached) return;
  const engine = getAudioEngine();
  if (!engine) return;
  const firstFile = cached.config.audio_file || cached.config.sound;
  if (firstFile && cached.config.definitions) {
    void fetchPackAudioFile(cached.id, cached.baseUrl, firstFile, engine.ctx);
  }
}

export function playKeySfx(
  settings?: Partial<AppSettings>,
  keyId?: string,
  overridePackId?: string
): void {
  const packId = overridePackId ?? settings?.sfx_pack ?? 'thocky';
  const enabled = overridePackId ? overridePackId !== 'none' : settings?.sound_feedback !== false;
  const volume = settings?.sfx_volume ?? 45;
  const pitch = settings?.sfx_pitch ?? 0;

  if (!enabled || packId === 'none' || volume <= 0) {
    return;
  }

  const volume01 = Math.max(0, Math.min(1, volume / 100));

  if (packId.startsWith('online:')) {
    const cached = getCachedOnlinePacks().find((p) => p.id === packId);
    if (cached) {
      void playCachedOnlinePack(cached, volume01, pitch, keyId).then((played) => {
        if (!played) {
          playSynthSwitch('thocky', volume01, pitch, keyId);
        }
      });
      return;
    }
  }

  playSynthSwitch(packId, volume01, pitch, keyId);
}
