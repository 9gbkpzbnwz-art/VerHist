import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Snowflake, Sparkles, Star, Wind, X } from 'lucide-react';

export type SnowStyle = 'classic' | 'crystal' | 'gold' | 'stars';
export type SnowDensity = 'light' | 'medium' | 'heavy';
export type SnowSpeed = 'slow' | 'normal' | 'brisk';
export type SnowSize = 'small' | 'medium' | 'large';

export interface SnowSettings {
  enabled: boolean;
  style: SnowStyle;
  density: SnowDensity;
  speed: SnowSpeed;
  size: SnowSize;
  wind: boolean;
}

const STORAGE_KEY = 'verhist_snow_v1';

export const DEFAULT_SNOW_SETTINGS: SnowSettings = {
  enabled: true,
  style: 'crystal',
  density: 'medium',
  speed: 'normal',
  size: 'medium',
  wind: true,
};

function sanitizeSnowSettings(raw: unknown): SnowSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SNOW_SETTINGS;
  const r = raw as Record<string, unknown>;
  return {
    enabled: typeof r.enabled === 'boolean' ? r.enabled : DEFAULT_SNOW_SETTINGS.enabled,
    style:
      r.style === 'classic' || r.style === 'crystal' || r.style === 'gold' || r.style === 'stars'
        ? r.style
        : DEFAULT_SNOW_SETTINGS.style,
    density:
      r.density === 'light' || r.density === 'medium' || r.density === 'heavy'
        ? r.density
        : DEFAULT_SNOW_SETTINGS.density,
    speed:
      r.speed === 'slow' || r.speed === 'normal' || r.speed === 'brisk'
        ? r.speed
        : DEFAULT_SNOW_SETTINGS.speed,
    size:
      r.size === 'small' || r.size === 'medium' || r.size === 'large'
        ? r.size
        : DEFAULT_SNOW_SETTINGS.size,
    wind: typeof r.wind === 'boolean' ? r.wind : DEFAULT_SNOW_SETTINGS.wind,
  };
}

export function useSnowSettings() {
  const [settings, setSettings] = useState<SnowSettings>(() => {
    if (typeof window === 'undefined') return DEFAULT_SNOW_SETTINGS;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) return DEFAULT_SNOW_SETTINGS;
      return sanitizeSnowSettings(JSON.parse(saved));
    } catch {
      return DEFAULT_SNOW_SETTINGS;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<SnowSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SNOW_SETTINGS);
  }, []);

  return { settings, updateSettings, resetSettings };
}

interface Flake {
  x: number;
  y: number;
  baseRadius: number;
  speedFactor: number;
  opacity: number;
  phase: number;
  swayAmp: number;
  swayFreq: number;
  rotation: number;
  spin: number;
  shade: number;
}

const DENSITY_COUNTS: Record<SnowDensity, number> = {
  light: 26,
  medium: 56,
  heavy: 108,
};

const SPEED_MULTIPLIERS: Record<SnowSpeed, number> = {
  slow: 0.55,
  normal: 1,
  brisk: 1.7,
};

const SIZE_MULTIPLIERS: Record<SnowSize, number> = {
  small: 0.72,
  medium: 1,
  large: 1.48,
};

function createFlake(width: number, height: number, randomY: boolean): Flake {
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -18 - Math.random() * 40,
    baseRadius: 2.2 + Math.random() * 4.4,
    speedFactor: 0.65 + Math.random() * 0.75,
    opacity: 0.42 + Math.random() * 0.5,
    phase: Math.random() * Math.PI * 2,
    swayAmp: 12 + Math.random() * 24,
    swayFreq: 0.6 + Math.random() * 1.1,
    rotation: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.9,
    shade: Math.random(),
  };
}

function drawCrystal(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ctx.moveTo(0, 0);
    ctx.lineTo(cos * r, sin * r);

    const branchDist = r * 0.58;
    const branchLen = r * 0.34;
    const bx = cos * branchDist;
    const by = sin * branchDist;

    ctx.moveTo(bx, by);
    ctx.lineTo(
      bx + Math.cos(angle + 0.55) * branchLen,
      by + Math.sin(angle + 0.55) * branchLen,
    );
    ctx.moveTo(bx, by);
    ctx.lineTo(
      bx + Math.cos(angle - 0.55) * branchLen,
      by + Math.sin(angle - 0.55) * branchLen,
    );
  }
  ctx.stroke();
}

function drawFourStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  const inner = r * 0.28;
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : inner;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

interface SnowfallOverlayProps {
  settings: SnowSettings;
  theme: 'light' | 'dark';
}

export const SnowfallOverlay: React.FC<SnowfallOverlayProps> = ({ settings, theme }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const settingsRef = useRef(settings);
  const themeRef = useRef(theme);

  settingsRef.current = settings;
  themeRef.current = theme;

  useEffect(() => {
    if (!settings.enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const targetCount = DENSITY_COUNTS[settings.density];
    const flakes: Flake[] = Array.from({ length: targetCount }, () =>
      createFlake(width, height, true),
    );

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      const cur = settingsRef.current;
      const isDark = themeRef.current === 'dark';

      const desiredCount = DENSITY_COUNTS[cur.density];
      while (flakes.length < desiredCount) {
        flakes.push(createFlake(width, height, true));
      }
      if (flakes.length > desiredCount) {
        flakes.length = desiredCount;
      }

      ctx.clearRect(0, 0, width, height);

      const speedMult = SPEED_MULTIPLIERS[cur.speed];
      const sizeMult = SIZE_MULTIPLIERS[cur.size];
      const windDrift = cur.wind ? 22 * speedMult : 0;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += (34 + f.baseRadius * 4.5) * f.speedFactor * speedMult * dt;
        const sway = cur.wind
          ? Math.sin(elapsed * f.swayFreq + f.phase) * f.swayAmp * dt
          : Math.sin(elapsed * 0.7 + f.phase) * 5 * dt;
        f.x += sway + windDrift * dt;
        f.rotation += f.spin * dt * (cur.speed === 'brisk' ? 1.4 : 1);

        if (f.y > height + 24) {
          f.y = -20 - Math.random() * 25;
          f.x = Math.random() * width;
        }
        if (f.x > width + 24) {
          f.x = -20;
        } else if (f.x < -24) {
          f.x = width + 20;
        }

        const r = f.baseRadius * sizeMult;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.globalAlpha = f.opacity;

        if (cur.style === 'gold') {
          const fill = isDark
            ? f.shade > 0.5
              ? '#e4c783'
              : '#d6ad62'
            : f.shade > 0.5
            ? '#b68a42'
            : '#82632c';
          ctx.fillStyle = fill;
          ctx.strokeStyle = fill;
          ctx.rotate(f.rotation);
          if (f.shade > 0.35) {
            ctx.lineWidth = Math.max(1, r * 0.16);
            drawCrystal(ctx, r * 1.45);
          } else {
            drawFourStar(ctx, r * 1.45);
          }
        } else if (cur.style === 'stars') {
          const fill = isDark
            ? f.shade > 0.55
              ? '#e4c783'
              : '#eef5ff'
            : f.shade > 0.55
            ? '#9a7432'
            : '#5c7ea6';
          ctx.fillStyle = fill;
          ctx.rotate(f.rotation);
          drawFourStar(ctx, r * 1.5);
        } else if (cur.style === 'crystal') {
          const stroke = isDark
            ? f.shade > 0.5
              ? '#ffffff'
              : '#cfe3fa'
            : f.shade > 0.5
            ? '#6488b4'
            : '#88a7cc';
          ctx.strokeStyle = stroke;
          ctx.lineCap = 'round';
          ctx.lineWidth = Math.max(1, r * 0.17);
          ctx.rotate(f.rotation);
          drawCrystal(ctx, r * 1.6);
        } else {
          // 'classic' soft snow circles
          const fill = isDark ? '#ffffff' : '#7ba0cb';
          ctx.fillStyle = fill;
          if (!isDark) {
            ctx.strokeStyle = 'rgba(255,255,255,0.75)';
            ctx.lineWidth = 1;
          }
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
          ctx.fill();
          if (!isDark) ctx.stroke();
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [settings.enabled, settings.density]);

  if (!settings.enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[35]"
    />
  );
};

interface SnowCustomizerPanelProps {
  settings: SnowSettings;
  onUpdate: (patch: Partial<SnowSettings>) => void;
  onReset: () => void;
  onClose: () => void;
}

const STYLE_OPTIONS: Array<{
  id: SnowStyle;
  label: string;
  preview: React.ReactNode;
}> = [
  {
    id: 'crystal',
    label: 'Кристали',
    preview: <Snowflake className="w-4 h-4 text-[#7fb3eb]" />,
  },
  {
    id: 'classic',
    label: 'Пухнасті',
    preview: <span className="w-3 h-3 rounded-full bg-current opacity-85 inline-block" />,
  },
  {
    id: 'gold',
    label: 'Золото VerHist',
    preview: <Sparkles className="w-4 h-4 text-[#d6ad62]" />,
  },
  {
    id: 'stars',
    label: 'Зірочки',
    preview: <Star className="w-4 h-4 text-[#d6ad62] fill-current" />,
  },
];

export const SnowCustomizerPanel: React.FC<SnowCustomizerPanelProps> = ({
  settings,
  onUpdate,
  onReset,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-label="Налаштування сніжинок"
      className="vh-dropdown-open w-[min(92vw,330px)] rounded-2xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#243044] dark:text-[#efe7d8] shadow-2xl p-4 space-y-4 z-50"
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#e9e1d3] dark:border-[#2a3b58]">
        <div className="flex items-center gap-2">
          <Snowflake className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
          <p className="font-display text-base font-bold text-[#101b2d] dark:text-[#fffdf8]">
            Сніжинки інтерфейсу
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрити налаштування снігу"
          className="w-8 h-8 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] flex items-center justify-center text-[#718096] dark:text-[#b4bfd0] hover:border-[#d6ad62]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Enable/Disable Row */}
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-[#526075] dark:text-[#b4bfd0]">
          Стан ефекту
        </span>
        <button
          type="button"
          onClick={() => onUpdate({ enabled: !settings.enabled })}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors min-h-[34px] ${
            settings.enabled
              ? 'border-[#d6ad62] bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
              : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5] dark:bg-[#0e1726] text-[#718096] dark:text-[#b4bfd0]'
          }`}
        >
          {settings.enabled ? 'Увімкнено' : 'Вимкнено'}
        </button>
      </div>

      {/* Style selector */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
          Вигляд сніжинок
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {STYLE_OPTIONS.map((opt) => {
            const active = settings.style === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdate({ style: opt.id, enabled: true })}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors min-h-[38px] ${
                  active
                    ? 'border-[#d6ad62] bg-[#fbf5e8] dark:bg-[#1d2e49] text-[#101b2d] dark:text-[#d6ad62]'
                    : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#0e1726] text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62]'
                }`}
              >
                {opt.preview}
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Density */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
          Кількість снігу
        </p>
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#f4ecd9] dark:bg-[#0c1422] border border-[#e9e1d3] dark:border-[#2a3b58]">
          {(
            [
              { id: 'light', label: 'Легкий' },
              { id: 'medium', label: 'Середній' },
              { id: 'heavy', label: 'Снігопад' },
            ] as Array<{ id: SnowDensity; label: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onUpdate({ density: opt.id, enabled: true })}
              className={`py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                settings.density === opt.id
                  ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                  : 'text-[#526075] dark:text-[#b4bfd0]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Size */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
          Розмір сніжинок
        </p>
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#f4ecd9] dark:bg-[#0c1422] border border-[#e9e1d3] dark:border-[#2a3b58]">
          {(
            [
              { id: 'small', label: 'Дрібні' },
              { id: 'medium', label: 'Середні' },
              { id: 'large', label: 'Великі' },
            ] as Array<{ id: SnowSize; label: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onUpdate({ size: opt.id, enabled: true })}
              className={`py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                settings.size === opt.id
                  ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                  : 'text-[#526075] dark:text-[#b4bfd0]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Speed */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
          Швидкість падіння
        </p>
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#f4ecd9] dark:bg-[#0c1422] border border-[#e9e1d3] dark:border-[#2a3b58]">
          {(
            [
              { id: 'slow', label: 'Плавно' },
              { id: 'normal', label: 'Помірно' },
              { id: 'brisk', label: 'Швидко' },
            ] as Array<{ id: SnowSpeed; label: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onUpdate({ speed: opt.id, enabled: true })}
              className={`py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                settings.speed === opt.id
                  ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                  : 'text-[#526075] dark:text-[#b4bfd0]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Wind + Reset footer */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#e9e1d3] dark:border-[#2a3b58]">
        <button
          type="button"
          onClick={() => onUpdate({ wind: !settings.wind })}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors min-h-[34px] ${
            settings.wind
              ? 'border-[#d6ad62] bg-[#fbf5e8] dark:bg-[#1d2e49] text-[#82632c] dark:text-[#d6ad62]'
              : 'border-[#e9e1d3] dark:border-[#2a3b58] text-[#718096] dark:text-[#b4bfd0]'
          }`}
        >
          <Wind className="w-3.5 h-3.5" />
          <span>Вітерець: {settings.wind ? 'так' : 'ні'}</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#718096] dark:text-[#b4bfd0] hover:text-[#101b2d] dark:hover:text-[#d6ad62] px-2 py-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Скинути</span>
        </button>
      </div>
    </div>
  );
};
