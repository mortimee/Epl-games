import React, { useEffect, useState } from 'react';
import { Bug, Copy, Download, Trash2, X } from 'lucide-react';
import { FootballMatchEngine } from '../engine/matchEngine';
import { SeasonSave } from '../types/football';
import { DebugLogEntry, debugLogger } from '../utils/debugLog';

interface DebugPanelProps {
  open: boolean;
  onClose: () => void;
  engineRef: React.MutableRefObject<FootballMatchEngine | null>;
  season: SeasonSave;
  storageKey: string;
  onResetStorage: () => void;
  isOnline: boolean;
  activeView: string;
}

export const DebugPanel: React.FC<DebugPanelProps> = ({
  open,
  onClose,
  engineRef,
  season,
  storageKey,
  onResetStorage,
  isOnline,
  activeView,
}) => {
  const [tab, setTab] = useState<'pitch' | 'state' | 'console'>('pitch');
  const [logs, setLogs] = useState<DebugLogEntry[]>(debugLogger.getEntries());
  const [overlayOn, setOverlayOn] = useState(false);
  const [fps, setFps] = useState(0);
  const [frameMs, setFrameMs] = useState(0);
  const [swCount, setSwCount] = useState<number>(0);
  const [copyNotice, setCopyNotice] = useState(false);
  const [engineSnap, setEngineSnap] = useState<ReturnType<FootballMatchEngine['getDebugState']> | null>(null);

  useEffect(() => {
    return debugLogger.subscribe(setLogs);
  }, []);

  useEffect(() => {
    if (!open) return;

    let raf = 0;
    let frames = 0;
    let lastSample = performance.now();
    let lastFrame = performance.now();

    const tick = (now: number) => {
      frames += 1;
      const delta = now - lastFrame;
      lastFrame = now;
      if (now - lastSample >= 250) {
        const measuredFps = Math.round((frames * 1000) / (now - lastSample));
        setFps(measuredFps);
        setFrameMs(Number(delta.toFixed(1)));
        frames = 0;
        lastSample = now;
        const eng = engineRef.current;
        setEngineSnap(eng ? eng.getDebugState() : null);
        if (eng) setOverlayOn(eng.isDebugOverlayEnabled());
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => setSwCount(regs.length))
        .catch(() => setSwCount(0));
    }

    return () => cancelAnimationFrame(raf);
  }, [open, engineRef]);

  if (!open) return null;

  const toggleOverlay = () => {
    const next = !overlayOn;
    setOverlayOn(next);
    engineRef.current?.setDebugOverlay(next);
    debugLogger.info('pitch', `Canvas debug overlay ${next ? 'enabled' : 'disabled'}`);
  };

  const rawSave = (() => {
    try {
      return localStorage.getItem(storageKey) || '';
    } catch {
      return '';
    }
  })();

  const saveBytes = new Blob([rawSave]).size;
  const playedFixtures = season.fixtures.filter((f) => f.played).length;
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  const exportSaveJson = () => {
    const blob = new Blob([JSON.stringify(season, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `touchline-debug-save-md${season.currentMatchday}.json`;
    a.click();
    URL.revokeObjectURL(url);
    debugLogger.info('storage', 'Exported season save JSON');
  };

  const copyLogs = async () => {
    const text = logs
      .map((l) => `[${l.time}] [${l.level.toUpperCase()}] ${l.source}: ${l.message}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text || 'No logs captured.');
      setCopyNotice(true);
      setTimeout(() => setCopyNotice(false), 1600);
    } catch {
      debugLogger.warn('clipboard', 'Clipboard write blocked in this browser context');
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[min(420px,calc(100vw-2rem))] rounded-xl border border-[#2f4155] bg-[#0e141c]/96 shadow-2xl backdrop-blur-md text-xs">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#232f3e] px-4 py-3">
        <div className="flex items-center gap-2">
          <Bug className="h-4 w-4 text-emerald-400" />
          <span className="font-display text-lg font-bold tracking-wide text-white">
            Debug Inspector
          </span>
          <span className="font-mono text-[10px] text-amber-400">
            {fps > 0 ? `${fps} FPS` : 'IDLE'}
          </span>
        </div>
        <button
          onClick={onClose}
          className="rounded-md p-1 text-slate-400 hover:bg-[#18202c] hover:text-white cursor-pointer"
          aria-label="Close debug panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[#1c2633] px-3 py-2">
        {([
          ['pitch', 'Live Pitch'],
          ['state', 'State & Env'],
          ['console', `Console (${logs.length})`],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
              tab === id
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:bg-[#18202c] hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="max-h-[380px] overflow-y-auto p-4 space-y-3">
        {tab === 'pitch' && (
          <>
            <div className="grid grid-cols-3 gap-2 font-mono text-[11px] tabular-nums">
              <div className="rounded-lg border border-[#1f2b3a] bg-[#121821] p-2.5">
                <div className="text-[10px] text-slate-400">FPS / Δt</div>
                <div className="mt-0.5 text-sm font-semibold text-emerald-400">
                  {fps} · {frameMs}ms
                </div>
              </div>
              <div className="rounded-lg border border-[#1f2b3a] bg-[#121821] p-2.5">
                <div className="text-[10px] text-slate-400">View</div>
                <div className="mt-0.5 text-sm font-semibold text-white capitalize truncate">
                  {activeView}
                </div>
              </div>
              <div className="rounded-lg border border-[#1f2b3a] bg-[#121821] p-2.5">
                <div className="text-[10px] text-slate-400">Entities</div>
                <div className="mt-0.5 text-sm font-semibold text-white">
                  {engineSnap?.entities ?? 0}
                </div>
              </div>
            </div>

            {engineSnap ? (
              <>
                <div className="rounded-lg border border-[#1f2b3a] bg-[#121821] p-3 space-y-1.5 font-mono text-[11px] tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Phase / Clock</span>
                    <span className="text-white">
                      {engineSnap.phase} · {engineSnap.minute}' (H{engineSnap.half})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Score / Mode</span>
                    <span className="text-white">
                      {engineSnap.score} · {engineSnap.simMode ? `SIM ${engineSnap.simSpeed}x` : 'LIVE'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Ball (x, y, z)</span>
                    <span className="text-emerald-400">
                      {engineSnap.ball.x}, {engineSnap.ball.y}, {engineSnap.ball.z}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Ball Velocity</span>
                    <span className="text-slate-200">
                      {engineSnap.ball.vx}, {engineSnap.ball.vy}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Owner</span>
                    <span className="text-white">{engineSnap.ball.owner || 'Loose ball'}</span>
                  </div>
                  {engineSnap.controlled && (
                    <div className="flex justify-between border-t border-[#1e2937] pt-1.5">
                      <span className="text-slate-400">Controlled</span>
                      <span className="text-white">
                        #{engineSnap.controlled.number} {engineSnap.controlled.name} · STA {engineSnap.controlled.stamina}%
                      </span>
                    </div>
                  )}
                </div>

                <label className="flex items-center justify-between rounded-lg border border-[#1f2b3a] bg-[#121821] px-3 py-2.5 cursor-pointer">
                  <span className="text-slate-200 font-medium">Canvas Hitboxes & Vectors</span>
                  <input
                    type="checkbox"
                    checked={overlayOn}
                    onChange={toggleOverlay}
                    className="h-4 w-4 accent-emerald-500"
                  />
                </label>

                <div>
                  <div className="mb-1.5 text-[11px] font-medium text-slate-400">
                    Quick Match Test Actions
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => {
                        engineRef.current?.debugAddGoal('home');
                        debugLogger.info('debug', 'Triggered +1 Home Goal');
                      }}
                      className="rounded-md border border-[#2a3849] bg-[#18202c] py-2 text-[11px] font-medium text-emerald-300 hover:bg-[#222d3d] cursor-pointer"
                    >
                      +1 Home Goal
                    </button>
                    <button
                      onClick={() => {
                        engineRef.current?.debugAddGoal('away');
                        debugLogger.info('debug', 'Triggered +1 Away Goal');
                      }}
                      className="rounded-md border border-[#2a3849] bg-[#18202c] py-2 text-[11px] font-medium text-amber-300 hover:bg-[#222d3d] cursor-pointer"
                    >
                      +1 Away Goal
                    </button>
                    <button
                      onClick={() => {
                        engineRef.current?.debugSetClockMinute(44);
                        debugLogger.info('debug', 'Jumped match clock to 44′');
                      }}
                      className="rounded-md border border-[#2a3849] bg-[#18202c] py-2 text-[11px] text-slate-200 hover:bg-[#222d3d] cursor-pointer"
                    >
                      Skip to 44′
                    </button>
                    <button
                      onClick={() => {
                        engineRef.current?.debugSetClockMinute(89);
                        debugLogger.info('debug', 'Jumped match clock to 89′');
                      }}
                      className="rounded-md border border-[#2a3849] bg-[#18202c] py-2 text-[11px] text-slate-200 hover:bg-[#222d3d] cursor-pointer"
                    >
                      Skip to 89′
                    </button>
                    <button
                      onClick={() => {
                        engineRef.current?.debugRefillStamina();
                        debugLogger.info('debug', 'Refilled all squad stamina to 100%');
                      }}
                      className="col-span-2 rounded-md border border-[#2a3849] bg-[#18202c] py-2 text-[11px] text-slate-200 hover:bg-[#222d3d] cursor-pointer"
                    >
                      Refill All Player Stamina
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-lg border border-dashed border-[#2a3849] bg-[#121821] p-4 text-center text-slate-400">
                Start or resume a live match to inspect pitch coordinates, toggle hitboxes, and trigger test goals.
              </div>
            )}
          </>
        )}

        {tab === 'state' && (
          <>
            <div className="rounded-lg border border-[#1f2b3a] bg-[#121821] p-3 space-y-1.5 font-mono text-[11px] tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">Build Mode</span>
                <span className="text-emerald-400">{import.meta.env.MODE} (sourcemaps on)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Network</span>
                <span className={isOnline ? 'text-emerald-400' : 'text-amber-400'}>
                  {isOnline ? 'Online' : 'Offline'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Display Mode</span>
                <span className="text-white">{isStandalone ? 'Standalone PWA' : 'Browser Tab'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Service Workers</span>
                <span className="text-white">{swCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Viewport</span>
                <span className="text-white">
                  {window.innerWidth} × {window.innerHeight}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-[#1f2b3a] bg-[#121821] p-3 space-y-1.5 font-mono text-[11px] tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">User Club</span>
                <span className="text-white uppercase">{season.userClubId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Matchday</span>
                <span className="text-white">{season.currentMatchday} / 38</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Fixtures Played</span>
                <span className="text-white">
                  {playedFixtures} / {season.fixtures.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Player Deltas</span>
                <span className="text-white">{Object.keys(season.playerDeltas).length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Save Size</span>
                <span className="text-white">{(saveBytes / 1024).toFixed(1)} KB</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={exportSaveJson}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#2a3849] bg-[#18202c] px-3 py-2 text-[11px] font-medium text-white hover:bg-[#222d3d] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Export Save JSON
              </button>
              <button
                onClick={() => {
                  onResetStorage();
                  debugLogger.warn('storage', 'Cleared localStorage and reset season');
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-[11px] font-medium text-rose-300 hover:bg-rose-500/20 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Reset Save
              </button>
            </div>
          </>
        )}

        {tab === 'console' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => debugLogger.warn('debug', 'Manual test log entry emitted')}
                className="rounded-md border border-[#2a3849] bg-[#18202c] px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-[#222d3d] cursor-pointer"
              >
                Emit Test Log
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={copyLogs}
                  className="inline-flex items-center gap-1 rounded-md border border-[#2a3849] bg-[#18202c] px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-[#222d3d] cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  {copyNotice ? 'Copied' : 'Copy'}
                </button>
                <button
                  onClick={() => debugLogger.clear()}
                  className="rounded-md border border-[#2a3849] bg-[#18202c] px-2.5 py-1.5 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="space-y-1.5 font-mono text-[10.5px]">
              {logs.length === 0 ? (
                <div className="rounded-lg border border-[#1f2b3a] bg-[#121821] p-4 text-center text-slate-500">
                  No log entries captured.
                </div>
              ) : (
                logs.map((entry) => (
                  <div
                    key={entry.id}
                    className={`rounded-md border px-2.5 py-1.5 break-words ${
                      entry.level === 'error'
                        ? 'border-rose-500/35 bg-rose-500/10 text-rose-200'
                        : entry.level === 'warn'
                          ? 'border-amber-500/35 bg-amber-500/10 text-amber-200'
                          : 'border-[#1f2b3a] bg-[#121821] text-slate-300'
                    }`}
                  >
                    <span className="text-slate-500 mr-1.5">{entry.time}</span>
                    <span className="font-semibold mr-1.5">[{entry.source}]</span>
                    <span>{entry.message}</span>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
