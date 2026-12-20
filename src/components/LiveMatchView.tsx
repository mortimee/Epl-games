import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  FastForward,
  Pause,
  Play,
  RefreshCw,
  Repeat2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  Club,
  MatchConfig,
  MatchResult,
  Mentality,
  Player,
} from '../types/football';
import {
  FootballMatchEngine,
  MatchHudSnapshot,
  PITCH_H,
  PITCH_W,
} from '../engine/matchEngine';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';
import { soundEngine } from '../audio/soundEngine';
import { debugLogger } from '../utils/debugLog';

interface LiveMatchViewProps {
  homeClub: Club;
  awayClub: Club;
  homePlayers: Player[];
  awayPlayers: Player[];
  config: MatchConfig;
  onExit: () => void;
  onComplete: (result: MatchResult) => void;
  onPlayAgain: () => void;
  onOpenSeason?: () => void;
  onEngineChange?: (engine: FootballMatchEngine | null) => void;
}

const MENTALITIES: Mentality[] = ['Defensive', 'Balanced', 'Attacking', 'Gegenpress'];

export const LiveMatchView: React.FC<LiveMatchViewProps> = ({
  homeClub,
  awayClub,
  homePlayers,
  awayPlayers,
  config,
  onExit,
  onComplete,
  onPlayAgain,
  onOpenSeason,
  onEngineChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<FootballMatchEngine | null>(null);
  const completedRef = useRef<MatchResult | null>(null);

  const [hud, setHud] = useState<MatchHudSnapshot | null>(null);
  const [finalResult, setFinalResult] = useState<MatchResult | null>(null);
  const [muted, setMuted] = useState(soundEngine.isMuted());
  const [subsOpen, setSubsOpen] = useState(false);
  const [selectedOutId, setSelectedOutId] = useState<string | null>(null);

  const homeXI = useMemo(() => {
    const starters = homePlayers.filter((p) => p.starter);
    return starters.length >= 11 ? starters.slice(0, 11) : homePlayers.slice(0, 11);
  }, [homePlayers]);

  const awayXI = useMemo(() => {
    const starters = awayPlayers.filter((p) => p.starter);
    return starters.length >= 11 ? starters.slice(0, 11) : awayPlayers.slice(0, 11);
  }, [awayPlayers]);

  useEffect(() => {
    completedRef.current = null;
    setFinalResult(null);

    const engine = new FootballMatchEngine(
      homeClub,
      awayClub,
      homeXI,
      awayXI,
      config,
      (snap) => setHud(snap),
      (res) => {
        if (completedRef.current) return;
        completedRef.current = res;
        debugLogger.info(
          'match',
          `FT ${homeClub.code} ${res.homeGoals}-${res.awayGoals} ${awayClub.code} (${res.wasSimulated ? 'sim' : 'live'})`
        );
        setFinalResult(res);
        onComplete(res);
      }
    );
    engineRef.current = engine;
    onEngineChange?.(engine);
    debugLogger.info(
      'match',
      `Kickoff ${homeClub.code} vs ${awayClub.code} (${config.difficulty}, ${config.matchLength}m)`
    );

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      engine.update(dt);
      if (ctx) {
        engine.render(ctx);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      engineRef.current = null;
      onEngineChange?.(null);
    };
    // Intentionally re-init only when matchup/mode changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [homeClub.id, awayClub.id, config.matchLength, config.difficulty, config.fixtureId]);

  useEffect(() => {
    const pressed = new Set<string>();
    const syncMovement = () => {
      engineRef.current?.setInput({
        up: pressed.has('KeyW') || pressed.has('ArrowUp'),
        down: pressed.has('KeyS') || pressed.has('ArrowDown'),
        left: pressed.has('KeyA') || pressed.has('ArrowLeft'),
        right: pressed.has('KeyD') || pressed.has('ArrowRight'),
        sprint: pressed.has('ShiftLeft') || pressed.has('ShiftRight'),
        chargeShot: pressed.has('KeyF') || pressed.has('KeyK') || pressed.has('KeyX') || pressed.has('Enter'),
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)
      ) {
        e.preventDefault();
      }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        engineRef.current?.togglePause();
        return;
      }
      if (!pressed.has(e.code)) {
        if (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyZ') {
          engineRef.current?.actionPass();
        } else if (e.code === 'KeyE' || e.code === 'KeyQ' || e.code === 'KeyL') {
          engineRef.current?.actionThroughBall();
        }
      }
      pressed.add(e.code);
      syncMovement();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressed.delete(e.code);
      syncMovement();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !engineRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * PITCH_W;
    const wy = ((e.clientY - rect.top) / rect.height) * PITCH_H;
    engineRef.current.handlePitchClick(wx, wy);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const totalPoss = (hud?.homeStats.possessionTicks || 0) + (hud?.awayStats.possessionTicks || 0);
  const homePossPct = totalPoss > 0 ? Math.round(((hud?.homeStats.possessionTicks || 0) / totalPoss) * 100) : 50;
  const awayPossPct = 100 - homePossPct;

  const homeOnPitch = useMemo(
    () =>
      (hud?.homeOnPitchIds || [])
        .map((id) => homePlayers.find((p) => p.id === id))
        .filter(Boolean) as Player[],
    [hud?.homeOnPitchIds, homePlayers]
  );

  const homeBench = useMemo(
    () => homePlayers.filter((p) => !(hud?.homeOnPitchIds || []).includes(p.id)),
    [hud?.homeOnPitchIds, homePlayers]
  );

  const motm = useMemo(() => {
    if (!finalResult) return null;
    const all = Object.values(finalResult.playerContributions).sort((a, b) => b.rating - a.rating);
    const best = all[0];
    if (!best) return null;
    const player = [...homePlayers, ...awayPlayers].find((p) => p.id === best.playerId);
    if (!player) return null;
    return { player, contrib: best };
  }, [finalResult, homePlayers, awayPlayers]);

  return (
    <div className="mx-auto w-full max-w-[1380px] px-4 py-5 sm:px-6">
      {/* Broadcast Scoreboard Top Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#232f3e] pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#232f3e] bg-[#121821] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-[#18202c] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Exit Match
          </button>
          <span className="hidden text-xs text-slate-400 sm:inline">
            {config.mode === 'season' ? `Matchday ${config.matchday}` : 'Friendly'} · {homeClub.stadium} · {config.difficulty}
          </span>
        </div>

        {/* Center Live Scoreline */}
        <div className="flex items-center gap-4 sm:gap-6">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-lg font-bold tracking-wide text-white sm:text-xl">
              {homeClub.shortName}
            </span>
            <ClubCrest club={homeClub} size={32} />
          </div>

          <div className="flex items-center gap-3 rounded-lg bg-[#121821] px-4 py-1.5 border border-[#232f3e]">
            <span className="font-mono text-2xl font-semibold text-white tabular-nums">
              {hud?.homeScore ?? 0}
            </span>
            <div className="flex flex-col items-center px-1">
              <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                {hud?.phase === 'halftime'
                  ? 'HT'
                  : hud?.phase === 'fulltime'
                    ? 'FT'
                    : `${hud?.minute ?? 1}'`}
              </span>
            </div>
            <span className="font-mono text-2xl font-semibold text-white tabular-nums">
              {hud?.awayScore ?? 0}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <ClubCrest club={awayClub} size={32} />
            <span className="font-display text-lg font-bold tracking-wide text-white sm:text-xl">
              {awayClub.shortName}
            </span>
          </div>
        </div>

        {/* Match Utility Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => engineRef.current?.setSimMode(!hud?.isSimMode)}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              hud?.isSimMode
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'border border-[#232f3e] bg-[#121821] text-slate-200 hover:bg-[#18202c]'
            }`}
          >
            {hud?.isSimMode ? 'Take Control' : 'Auto-Sim'}
          </button>

          {hud?.isSimMode && (
            <button
              onClick={() => {
                const next = hud.simSpeed === 1 ? 2 : hud.simSpeed === 2 ? 4 : 1;
                engineRef.current?.setSimSpeed(next);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#232f3e] bg-[#121821] px-2.5 py-2 font-mono text-xs font-medium text-slate-200 hover:bg-[#18202c] cursor-pointer"
              title="Simulation speed"
            >
              <FastForward className="h-3.5 w-3.5" />
              {hud.simSpeed}x
            </button>
          )}

          <button
            onClick={() => setSubsOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#232f3e] bg-[#121821] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-[#18202c] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Repeat2 className="h-3.5 w-3.5" />
            Subs ({hud?.subsUsed ?? 0}/{hud?.maxSubs ?? 5})
          </button>

          <button
            onClick={() => engineRef.current?.togglePause()}
            className="rounded-lg border border-[#232f3e] bg-[#121821] p-2 text-slate-200 hover:bg-[#18202c] cursor-pointer"
            aria-label={hud?.paused ? 'Resume match' : 'Pause match'}
          >
            {hud?.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>

          <button
            onClick={toggleMute}
            className="rounded-lg border border-[#232f3e] bg-[#121821] p-2 text-slate-200 hover:bg-[#18202c] cursor-pointer"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Main Arena: Live Pitch Canvas + Compact Matchday Sidebar */}
      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_300px]">
        <div className="flex flex-col gap-3">
          {/* Pitch Canvas Container */}
          <div className="relative overflow-hidden rounded-xl border border-[#232f3e] bg-[#0e1714]">
            <canvas
              ref={canvasRef}
              width={PITCH_W}
              height={PITCH_H}
              onClick={handleCanvasClick}
              className="block w-full aspect-[1050/680] cursor-crosshair select-none"
            />

            {/* Goal / Kickoff Banner (unobtrusive center scrim only during dead-ball moments) */}
            {hud?.bannerText && hud.phase !== 'halftime' && hud.phase !== 'fulltime' && (
              <div className="pointer-events-none absolute inset-x-0 top-6 flex justify-center px-4">
                <div className="rounded-lg bg-[#0b0f14]/90 border border-[#2d3b4d] px-6 py-2.5 text-center backdrop-blur-sm">
                  <div className="font-display text-2xl font-bold tracking-wide text-white sm:text-3xl">
                    {hud.bannerText}
                  </div>
                  {hud.bannerSub && (
                    <div className="mt-0.5 text-xs font-medium text-emerald-300">
                      {hud.bannerSub}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Pause Overlay */}
            {hud?.paused && hud.phase !== 'halftime' && hud.phase !== 'fulltime' && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#0b0f14]/75 backdrop-blur-[2px]">
                <div className="rounded-xl border border-[#232f3e] bg-[#121821] px-8 py-6 text-center">
                  <h2 className="font-display text-3xl font-bold text-white">Match Paused</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    {homeClub.shortName} {hud.homeScore} — {hud.awayScore} {awayClub.shortName} · {hud.minute}'
                  </p>
                  <div className="mt-5 flex items-center justify-center gap-3">
                    <button
                      onClick={() => engineRef.current?.togglePause()}
                      className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                    >
                      Resume Match
                    </button>
                    <button
                      onClick={onExit}
                      className="rounded-lg border border-[#232f3e] px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-[#18202c] cursor-pointer"
                    >
                      Quit
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Halftime Overlay */}
            {hud?.phase === 'halftime' && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#0b0f14]/82 p-4 backdrop-blur-[2px]">
                <div className="w-full max-w-md rounded-xl border border-[#232f3e] bg-[#121821] p-6">
                  <div className="text-center text-xs font-medium text-slate-400">
                    Halftime · {homeClub.stadium}
                  </div>
                  <div className="mt-3 flex items-center justify-center gap-6">
                    <div className="flex flex-col items-center gap-1">
                      <ClubCrest club={homeClub} size={42} />
                      <span className="font-display text-lg font-bold text-white">{homeClub.shortName}</span>
                    </div>
                    <div className="font-mono text-4xl font-semibold text-white tabular-nums">
                      {hud.homeScore} – {hud.awayScore}
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <ClubCrest club={awayClub} size={42} />
                      <span className="font-display text-lg font-bold text-white">{awayClub.shortName}</span>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-y-2 border-y border-[#232f3e] py-3 text-center text-xs">
                    <span className="font-mono text-white tabular-nums">{homePossPct}%</span>
                    <span className="text-slate-400">Possession</span>
                    <span className="font-mono text-white tabular-nums">{awayPossPct}%</span>
                    <span className="font-mono text-white tabular-nums">{hud.homeStats.shots} ({hud.homeStats.shotsOnTarget})</span>
                    <span className="text-slate-400">Shots (On)</span>
                    <span className="font-mono text-white tabular-nums">{hud.awayStats.shots} ({hud.awayStats.shotsOnTarget})</span>
                    <span className="font-mono text-white tabular-nums">{hud.homeStats.xG.toFixed(2)}</span>
                    <span className="text-slate-400">Expected Goals</span>
                    <span className="font-mono text-white tabular-nums">{hud.awayStats.xG.toFixed(2)}</span>
                  </div>

                  <div className="mt-5 flex justify-center">
                    <button
                      onClick={() => engineRef.current?.startSecondHalf()}
                      className="rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 cursor-pointer"
                    >
                      Start Second Half
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Full-Time Overlay */}
            {hud?.phase === 'fulltime' && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#0b0f14]/88 p-4 backdrop-blur-sm">
                <div className="w-full max-w-lg rounded-xl border border-[#232f3e] bg-[#121821] p-6">
                  <div className="text-center text-xs font-medium text-emerald-400">
                    Full Time · {config.mode === 'season' ? `Matchday ${config.matchday}` : 'Friendly Result'}
                  </div>
                  <div className="mt-3 flex items-center justify-center gap-6">
                    <div className="flex flex-col items-center gap-1.5">
                      <ClubCrest club={homeClub} size={46} />
                      <span className="font-display text-xl font-bold text-white">{homeClub.shortName}</span>
                    </div>
                    <div className="font-mono text-5xl font-semibold text-white tabular-nums">
                      {hud.homeScore} – {hud.awayScore}
                    </div>
                    <div className="flex flex-col items-center gap-1.5">
                      <ClubCrest club={awayClub} size={46} />
                      <span className="font-display text-xl font-bold text-white">{awayClub.shortName}</span>
                    </div>
                  </div>

                  {motm && (
                    <div className="mt-4 flex items-center justify-between border-y border-[#232f3e] py-3 text-xs">
                      <span className="text-slate-400">Player of the Match</span>
                      <div className="flex items-center gap-2.5">
                        <PlayerAvatar
                          player={motm.player}
                          club={motm.player.clubId === homeClub.id ? homeClub : awayClub}
                          size={28}
                        />
                        <span className="font-medium text-white">
                          {motm.player.name}
                          <span className="ml-2 font-mono text-amber-400 tabular-nums">
                            {motm.contrib.rating.toFixed(1)}
                          </span>
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-3 gap-y-2 text-center text-xs">
                    <span className="font-mono text-white tabular-nums">{homePossPct}%</span>
                    <span className="text-slate-400">Possession</span>
                    <span className="font-mono text-white tabular-nums">{awayPossPct}%</span>
                    <span className="font-mono text-white tabular-nums">{hud.homeStats.shots} ({hud.homeStats.shotsOnTarget})</span>
                    <span className="text-slate-400">Shots (On Target)</span>
                    <span className="font-mono text-white tabular-nums">{hud.awayStats.shots} ({hud.awayStats.shotsOnTarget})</span>
                    <span className="font-mono text-white tabular-nums">{hud.homeStats.xG.toFixed(2)}</span>
                    <span className="text-slate-400">Expected Goals</span>
                    <span className="font-mono text-white tabular-nums">{hud.awayStats.xG.toFixed(2)}</span>
                    <span className="font-mono text-white tabular-nums">{hud.homeStats.passesCompleted}</span>
                    <span className="text-slate-400">Passes Completed</span>
                    <span className="font-mono text-white tabular-nums">{hud.awayStats.passesCompleted}</span>
                    <span className="font-mono text-white tabular-nums">{hud.homeStats.saves}</span>
                    <span className="text-slate-400">Goalkeeper Saves</span>
                    <span className="font-mono text-white tabular-nums">{hud.awayStats.saves}</span>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    {config.mode === 'season' && onOpenSeason ? (
                      <button
                        onClick={onOpenSeason}
                        className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                      >
                        View League Table
                      </button>
                    ) : (
                      <button
                        onClick={onPlayAgain}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                      >
                        <RefreshCw className="h-4 w-4" />
                        Play Again
                      </button>
                    )}
                    <button
                      onClick={onExit}
                      className="rounded-lg border border-[#232f3e] px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-[#18202c] cursor-pointer"
                    >
                      Back to Hub
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Control Bar Below Pitch */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#232f3e] bg-[#121821] px-4 py-3">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span>
                Controlling{' '}
                <strong className="text-white">
                  #{hud?.controlledPlayerNumber ?? '-'} {hud?.controlledPlayerName || ''}
                </strong>
              </span>
              <span className="hidden text-slate-600 sm:inline">·</span>
              <div className="flex items-center gap-2">
                <span className="text-slate-400">Stamina</span>
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#232f3e]">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-150"
                    style={{ width: `${hud?.controlledPlayerStamina ?? 100}%` }}
                  />
                </div>
                <span className="font-mono text-slate-200 tabular-nums">
                  {hud?.controlledPlayerStamina ?? 100}%
                </span>
              </div>
            </div>

            {/* Interactive Touch / Click Action Buttons + Keyboard Hint */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onMouseDown={() => engineRef.current?.actionPass()}
                className="rounded-lg border border-[#2a3849] bg-[#18202c] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#222d3d] cursor-pointer"
              >
                Pass / Switch <span className="ml-1 font-mono text-[10px] text-slate-400">Space</span>
              </button>
              <button
                onMouseDown={() => engineRef.current?.actionThroughBall()}
                className="rounded-lg border border-[#2a3849] bg-[#18202c] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#222d3d] cursor-pointer"
              >
                Through <span className="ml-1 font-mono text-[10px] text-slate-400">Q / E</span>
              </button>
              <button
                onMouseDown={() => engineRef.current?.setInput({ chargeShot: true })}
                onMouseUp={() => engineRef.current?.setInput({ chargeShot: false })}
                onMouseLeave={() => engineRef.current?.setInput({ chargeShot: false })}
                className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                Shoot / Tackle <span className="ml-1 font-mono text-[10px] text-emerald-950/80">F / K</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
            <span>Move: WASD or Arrow Keys · Sprint: Shift · Or click anywhere on the pitch to pass or shoot at goal</span>
            <span>Pause: P / Esc</span>
          </div>
        </div>

        {/* Right Broadcast Sidebar */}
        <aside className="flex flex-col gap-4">
          {/* Tactics Selector */}
          <div className="rounded-xl border border-[#232f3e] bg-[#121821] p-4">
            <h3 className="text-xs font-semibold text-slate-300">Tactical Mentality</h3>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {MENTALITIES.map((m) => (
                <button
                  key={m}
                  onClick={() => engineRef.current?.setMentality(m)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    hud?.userMentality === m
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'bg-[#18202c] text-slate-300 hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Live Match Stats */}
          <div className="rounded-xl border border-[#232f3e] bg-[#121821] p-4">
            <h3 className="text-xs font-semibold text-slate-300">Live Statistics</h3>

            <div className="mt-3">
              <div className="flex justify-between text-xs font-mono tabular-nums">
                <span className="text-white">{homePossPct}%</span>
                <span className="font-sans text-slate-400">Possession</span>
                <span className="text-white">{awayPossPct}%</span>
              </div>
              <div className="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full bg-[#232f3e]">
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${homePossPct}%`, backgroundColor: homeClub.primaryColor }}
                />
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${awayPossPct}%`, backgroundColor: awayClub.primaryColor }}
                />
              </div>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              {[
                ['Shots', hud?.homeStats.shots ?? 0, hud?.awayStats.shots ?? 0],
                ['On Target', hud?.homeStats.shotsOnTarget ?? 0, hud?.awayStats.shotsOnTarget ?? 0],
                ['xG', (hud?.homeStats.xG ?? 0).toFixed(2), (hud?.awayStats.xG ?? 0).toFixed(2)],
                ['Passes', hud?.homeStats.passesCompleted ?? 0, hud?.awayStats.passesCompleted ?? 0],
                ['Tackles', hud?.homeStats.tacklesWon ?? 0, hud?.awayStats.tacklesWon ?? 0],
                ['Saves', hud?.homeStats.saves ?? 0, hud?.awayStats.saves ?? 0],
              ].map(([label, hVal, aVal]) => (
                <div key={String(label)} className="grid grid-cols-3 items-center border-b border-[#1b2430] pb-1.5 last:border-b-0 last:pb-0">
                  <span className="font-mono text-white tabular-nums">{hVal}</span>
                  <span className="text-center text-slate-400">{label}</span>
                  <span className="text-right font-mono text-white tabular-nums">{aVal}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Substitutions Drawer */}
          {subsOpen && (
            <div className="rounded-xl border border-[#232f3e] bg-[#121821] p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-300">
                  Substitutions ({hud?.subsUsed ?? 0}/{hud?.maxSubs ?? 5})
                </h3>
                <button
                  onClick={() => setSubsOpen(false)}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">
                Select an outfield player off, then pick a fresh substitute.
              </p>
              <div className="mt-3 max-h-36 space-y-1 overflow-y-auto pr-1">
                {homeOnPitch
                  .filter((p) => p.position !== 'GK')
                  .map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedOutId(p.id)}
                      className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs cursor-pointer ${
                        selectedOutId === p.id
                          ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                          : 'bg-[#18202c] text-slate-200 hover:bg-[#222d3d]'
                      }`}
                    >
                      <span>#{p.number} {p.shortName}</span>
                      <span className="font-mono text-[10px] text-slate-400">{p.detailedPos} · {p.overall}</span>
                    </button>
                  ))}
              </div>
              {selectedOutId && (
                <div className="mt-3 border-t border-[#232f3e] pt-2.5">
                  <div className="text-[11px] text-emerald-400 mb-1.5">Bring on:</div>
                  <div className="space-y-1">
                    {homeBench.map((sub) => (
                      <button
                        key={sub.id}
                        onClick={() => {
                          engineRef.current?.substitutePlayer(selectedOutId, sub);
                          setSelectedOutId(null);
                        }}
                        className="flex w-full items-center justify-between rounded bg-emerald-500/15 px-2 py-1.5 text-xs text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                      >
                        <span>#{sub.number} {sub.shortName}</span>
                        <span className="font-mono text-[10px]">{sub.detailedPos} · {sub.overall}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Match Feed */}
          <div className="flex-1 rounded-xl border border-[#232f3e] bg-[#121821] p-4">
            <h3 className="text-xs font-semibold text-slate-300">Match Commentary</h3>
            <div className="mt-3 max-h-60 space-y-2.5 overflow-y-auto pr-1 text-xs">
              {(hud?.events || []).slice(0, 12).map((evt) => (
                <div key={evt.id} className="flex gap-2.5 border-b border-[#1b2430] pb-2 last:border-b-0">
                  <span className="font-mono text-slate-400 tabular-nums shrink-0">
                    {evt.minute}'
                  </span>
                  <div className="min-w-0">
                    <span
                      className={`font-semibold ${
                        evt.type === 'goal'
                          ? 'text-emerald-400'
                          : evt.type === 'yellow'
                            ? 'text-amber-400'
                            : 'text-slate-100'
                      }`}
                    >
                      {evt.type === 'goal' ? `GOAL · ${evt.playerName}` : evt.playerName}
                    </span>
                    <p className="text-[11px] text-slate-400">{evt.note}</p>
                  </div>
                </div>
              ))}
              {(!hud?.events || hud.events.length === 0) && (
                <p className="text-slate-500">Match events will appear here.</p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
