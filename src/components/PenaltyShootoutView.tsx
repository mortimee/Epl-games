import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Club, MEDIA_ASSETS, Player } from '../types/football';
import { EPL_CLUBS } from '../data/eplClubs';
import { getClubStartingXI } from '../data/eplPlayers';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';
import { soundEngine } from '../audio/soundEngine';

interface PenaltyShootoutViewProps {
  initialClubId: string;
  onSaveHighScore?: (clubId: string, wins: number) => void;
}

type KickOutcome = 'scored' | 'saved' | 'missed';
type ShootoutPhase = 'setup' | 'user_kick' | 'user_keep' | 'animating' | 'complete';

interface TargetZone {
  id: number;
  label: string;
  xPct: number;
  yPct: number;
  difficulty: number; // higher = harder for keeper, slightly higher miss risk
}

const TARGET_ZONES: TargetZone[] = [
  { id: 0, label: 'Top Left', xPct: 16, yPct: 22, difficulty: 0.24 },
  { id: 1, label: 'Top Center', xPct: 50, yPct: 20, difficulty: 0.14 },
  { id: 2, label: 'Top Right', xPct: 84, yPct: 22, difficulty: 0.24 },
  { id: 3, label: 'Bottom Left', xPct: 17, yPct: 76, difficulty: 0.16 },
  { id: 4, label: 'Bottom Center', xPct: 50, yPct: 78, difficulty: 0.08 },
  { id: 5, label: 'Bottom Right', xPct: 83, yPct: 76, difficulty: 0.16 },
];

export const PenaltyShootoutView: React.FC<PenaltyShootoutViewProps> = ({
  initialClubId,
  onSaveHighScore,
}) => {
  const [homeClubId, setHomeClubId] = useState(initialClubId);
  const [awayClubId, setAwayClubId] = useState(
    initialClubId === 'mci' ? 'ars' : 'mci'
  );
  const [phase, setPhase] = useState<ShootoutPhase>('setup');
  const [homeKicks, setHomeKicks] = useState<KickOutcome[]>([]);
  const [awayKicks, setAwayKicks] = useState<KickOutcome[]>([]);
  const [lastMessage, setLastMessage] = useState<string>('');
  const [ballPos, setBallPos] = useState<{ x: number; y: number; scale: number }>({
    x: 50,
    y: 120,
    scale: 1,
  });
  const [keeperPos, setKeeperPos] = useState<{ x: number; y: number }>({ x: 50, y: 66 });
  const [selectedPower, setSelectedPower] = useState<number>(72);
  const [streakWins, setStreakWins] = useState<number>(0);

  const homeClub: Club = useMemo(
    () => EPL_CLUBS.find((c) => c.id === homeClubId) || EPL_CLUBS[0],
    [homeClubId]
  );
  const awayClub: Club = useMemo(
    () => EPL_CLUBS.find((c) => c.id === awayClubId) || EPL_CLUBS[1],
    [awayClubId]
  );

  const homeTakers: Player[] = useMemo(() => {
    const xi = getClubStartingXI(homeClub.id);
    return [...xi]
      .filter((p) => p.position !== 'GK')
      .sort((a, b) => b.attributes.shooting - a.attributes.shooting)
      .slice(0, 5);
  }, [homeClub.id]);

  const awayTakers: Player[] = useMemo(() => {
    const xi = getClubStartingXI(awayClub.id);
    return [...xi]
      .filter((p) => p.position !== 'GK')
      .sort((a, b) => b.attributes.shooting - a.attributes.shooting)
      .slice(0, 5);
  }, [awayClub.id]);

  const homeGk = useMemo(
    () => getClubStartingXI(homeClub.id).find((p) => p.position === 'GK') || getClubStartingXI(homeClub.id)[0],
    [homeClub.id]
  );
  const awayGk = useMemo(
    () => getClubStartingXI(awayClub.id).find((p) => p.position === 'GK') || getClubStartingXI(awayClub.id)[0],
    [awayClub.id]
  );

  const homeScore = homeKicks.filter((k) => k === 'scored').length;
  const awayScore = awayKicks.filter((k) => k === 'scored').length;
  const activeHomeTaker = homeTakers[homeKicks.length % homeTakers.length];
  const activeAwayTaker = awayTakers[awayKicks.length % awayTakers.length];

  const checkWinner = (hk: KickOutcome[], ak: KickOutcome[]): 'home' | 'away' | null => {
    const hs = hk.filter((k) => k === 'scored').length;
    const as = ak.filter((k) => k === 'scored').length;

    if (hk.length <= 5 && ak.length <= 5) {
      const homeRem = 5 - hk.length;
      const awayRem = 5 - ak.length;
      if (hs > as + awayRem) return 'home';
      if (as > hs + homeRem) return 'away';
    }
    if (hk.length >= 5 && ak.length >= 5 && hk.length === ak.length && hs !== as) {
      return hs > as ? 'home' : 'away';
    }
    return null;
  };

  const startShootout = () => {
    soundEngine.playWhistle('short');
    setHomeKicks([]);
    setAwayKicks([]);
    setBallPos({ x: 50, y: 120, scale: 1 });
    setKeeperPos({ x: 50, y: 66 });
    setLastMessage(`Choose a target corner for ${homeTakers[0].name}`);
    setPhase('user_kick');
  };

  const handleUserShoot = (zone: TargetZone) => {
    if (phase !== 'user_kick') return;
    setPhase('animating');

    const shooter = activeHomeTaker;
    const shoNorm = shooter.attributes.shooting / 100;
    const gkNorm = (awayGk.attributes.gk || 80) / 100;

    // Power penalty if maxed out on a tight top corner
    const missRisk = Math.max(
      0.03,
      (zone.difficulty * 0.6) + (selectedPower > 86 ? (selectedPower - 86) * 0.015 : 0) - (shoNorm - 0.72) * 0.35
    );
    const keeperZone = TARGET_ZONES[Math.floor(Math.random() * TARGET_ZONES.length)];
    const sameSide =
      (zone.xPct < 35 && keeperZone.xPct < 35) ||
      (zone.xPct > 65 && keeperZone.xPct > 65) ||
      (zone.xPct === 50 && keeperZone.xPct === 50);

    let outcome: KickOutcome = 'scored';
    if (Math.random() < missRisk) {
      outcome = 'missed';
    } else if (sameSide) {
      const saveProb = zone.yPct < 30 ? gkNorm * 0.42 : gkNorm * 0.78;
      if (Math.random() < saveProb) outcome = 'saved';
    }

    setKeeperPos({ x: keeperZone.xPct, y: keeperZone.yPct < 35 ? 46 : 70 });
    setBallPos({
      x: outcome === 'missed' ? (zone.xPct < 50 ? zone.xPct - 18 : zone.xPct + 18) : zone.xPct,
      y: outcome === 'missed' ? zone.yPct - 18 : zone.yPct,
      scale: 0.42,
    });

    if (outcome === 'scored') {
      soundEngine.playKick(selectedPower / 100);
      setTimeout(() => soundEngine.playGoalRoar(), 180);
      setLastMessage(`Goal! ${shooter.shortName} finds the ${zone.label.toLowerCase()}.`);
    } else if (outcome === 'saved') {
      soundEngine.playKick(selectedPower / 100);
      setTimeout(() => soundEngine.playSave(), 200);
      setLastMessage(`Saved! ${awayGk.shortName} denies ${shooter.shortName}.`);
    } else {
      soundEngine.playKick(1);
      setTimeout(() => soundEngine.playPostHit(), 220);
      setLastMessage(`Off target! ${shooter.shortName} fires wide of the frame.`);
    }

    const nextHome = [...homeKicks, outcome];
    setHomeKicks(nextHome);

    setTimeout(() => {
      const winner = checkWinner(nextHome, awayKicks);
      if (winner) {
        setPhase('complete');
        if (winner === 'home') {
          const nextStreak = streakWins + 1;
          setStreakWins(nextStreak);
          onSaveHighScore?.(homeClub.id, nextStreak);
          setLastMessage(`${homeClub.name} wins the shootout.`);
        } else {
          setStreakWins(0);
          setLastMessage(`${awayClub.name} wins the shootout.`);
        }
        return;
      }
      setBallPos({ x: 50, y: 120, scale: 1 });
      setKeeperPos({ x: 50, y: 66 });
      setPhase('user_keep');
      setLastMessage(`Dive to stop ${activeAwayTaker.name}'s penalty.`);
    }, 1150);
  };

  const handleUserDive = (diveZone: TargetZone) => {
    if (phase !== 'user_keep') return;
    setPhase('animating');

    const taker = activeAwayTaker;
    const shotZone = TARGET_ZONES[Math.floor(Math.random() * TARGET_ZONES.length)];
    const gkNorm = (homeGk.attributes.gk || 80) / 100;
    const shoNorm = taker.attributes.shooting / 100;

    const sameSide =
      (diveZone.xPct < 35 && shotZone.xPct < 35) ||
      (diveZone.xPct > 65 && shotZone.xPct > 65) ||
      (diveZone.xPct === 50 && shotZone.xPct === 50);

    let outcome: KickOutcome = 'scored';
    if (Math.random() < 0.08 + (0.85 - shoNorm) * 0.14) {
      outcome = 'missed';
    } else if (sameSide) {
      const saveProb = diveZone.id === shotZone.id ? 0.65 + gkNorm * 0.3 : 0.45 + gkNorm * 0.25;
      if (Math.random() < saveProb) outcome = 'saved';
    }

    setKeeperPos({ x: diveZone.xPct, y: diveZone.yPct < 35 ? 46 : 70 });
    setBallPos({
      x: outcome === 'missed' ? (shotZone.xPct < 50 ? shotZone.xPct - 18 : shotZone.xPct + 18) : shotZone.xPct,
      y: outcome === 'missed' ? shotZone.yPct - 18 : shotZone.yPct,
      scale: 0.42,
    });

    if (outcome === 'scored') {
      soundEngine.playKick(0.82);
      setLastMessage(`${taker.shortName} converts for ${awayClub.shortName}.`);
    } else if (outcome === 'saved') {
      soundEngine.playKick(0.75);
      setTimeout(() => soundEngine.playSave(), 200);
      setTimeout(() => soundEngine.playGoalRoar(), 260);
      setLastMessage(`What a save! ${homeGk.shortName} keeps out ${taker.shortName}.`);
    } else {
      soundEngine.playKick(0.95);
      setTimeout(() => soundEngine.playPostHit(), 220);
      setLastMessage(`Missed! ${taker.shortName} drags it past the post.`);
    }

    const nextAway = [...awayKicks, outcome];
    setAwayKicks(nextAway);

    setTimeout(() => {
      const winner = checkWinner(homeKicks, nextAway);
      if (winner) {
        setPhase('complete');
        if (winner === 'home') {
          const nextStreak = streakWins + 1;
          setStreakWins(nextStreak);
          onSaveHighScore?.(homeClub.id, nextStreak);
          setLastMessage(`${homeClub.name} wins the shootout.`);
        } else {
          setStreakWins(0);
          setLastMessage(`${awayClub.name} wins the shootout.`);
        }
        return;
      }
      setBallPos({ x: 50, y: 120, scale: 1 });
      setKeeperPos({ x: 50, y: 66 });
      setPhase('user_kick');
      const nextTaker = homeTakers[homeKicks.length % homeTakers.length];
      setLastMessage(`Pick a target corner for ${nextTaker.name}.`);
    }, 1150);
  };

  const renderDots = (kicks: KickOutcome[]) => {
    const slots = Math.max(5, kicks.length);
    return (
      <div className="flex items-center gap-1.5">
        {Array.from({ length: slots }).map((_, i) => {
          const k = kicks[i];
          return (
            <span
              key={i}
              className={`inline-flex h-5 w-5 items-center justify-center rounded-sm font-mono text-[10px] font-semibold ${
                k === 'scored'
                  ? 'bg-emerald-500 text-slate-950'
                  : k === 'saved' || k === 'missed'
                    ? 'bg-rose-500/85 text-white'
                    : 'bg-[#1f2937] text-slate-500'
              }`}
              title={k || 'Pending'}
            >
              {k === 'scored' ? 'O' : k ? 'X' : '·'}
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#232f3e] pb-6">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Penalty Shootout
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Best of five kicks, then sudden death. Real shooter finishing and goalkeeper reflexes decide every kick.
          </p>
        </div>
        {streakWins > 0 && (
          <div className="text-right">
            <div className="text-xs text-slate-400">Win Streak</div>
            <div className="font-mono text-2xl font-semibold text-amber-400 tabular-nums">
              {streakWins}
            </div>
          </div>
        )}
      </div>

      {/* Club Selection Setup */}
      {phase === 'setup' ? (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 relative overflow-hidden rounded-xl border border-[#232f3e] min-h-[340px]">
            <img
              src={MEDIA_ASSETS.penaltySpotlight}
              alt="Penalty spot under floodlights"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f14] via-[#0b0f14]/45 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6">
              <div className="text-xs text-emerald-400 font-medium">
                {homeClub.stadium} · Under Floodlights
              </div>
              <div className="mt-2 flex items-center gap-4">
                <ClubCrest club={homeClub} size={42} />
                <span className="font-display text-3xl font-bold text-white">
                  {homeClub.shortName} vs {awayClub.shortName}
                </span>
                <ClubCrest club={awayClub} size={42} />
              </div>
              <p className="mt-2 text-xs text-slate-300">
                Lead taker: {homeTakers[0].name} ({homeTakers[0].attributes.shooting} SHO) · Keeper: {homeGk.name} ({homeGk.attributes.gk} GK)
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-[#232f3e] bg-[#121821] p-6">
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-medium text-slate-400">Your Club</label>
                <select
                  value={homeClubId}
                  onChange={(e) => setHomeClubId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#2a3849] bg-[#0b0f14] px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  {EPL_CLUBS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.overallRating} OVR)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400">Opponent Club</label>
                <select
                  value={awayClubId}
                  onChange={(e) => setAwayClubId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#2a3849] bg-[#0b0f14] px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  {EPL_CLUBS.filter((c) => c.id !== homeClubId).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.overallRating} OVR)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-400 mb-2">Your Five Penalty Takers</div>
                <div className="space-y-1.5">
                  {homeTakers.map((p, idx) => (
                    <div key={p.id} className="flex items-center justify-between text-xs border-b border-[#1c2633] pb-1.5 last:border-b-0">
                      <div className="flex items-center gap-2.5 text-slate-200">
                        <span className="font-mono text-slate-500 w-4">{idx + 1}.</span>
                        <PlayerAvatar player={p} club={homeClub} size={24} />
                        <span>{p.name}</span>
                      </div>
                      <span className="font-mono text-emerald-400 tabular-nums">
                        {p.attributes.shooting} SHO
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={startShootout}
              className="mt-6 w-full rounded-lg bg-emerald-500 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 cursor-pointer"
            >
              Start Shootout
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {/* Shootout Scoreboard */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#232f3e] bg-[#121821] px-5 py-4">
            <div className="flex items-center gap-4">
              <ClubCrest club={homeClub} size={36} />
              <div>
                <div className="font-display text-xl font-bold text-white">{homeClub.shortName}</div>
                {renderDots(homeKicks)}
              </div>
            </div>

            <div className="text-center">
              <div className="font-mono text-4xl font-semibold text-white tabular-nums">
                {homeScore} – {awayScore}
              </div>
              <div className="text-[11px] font-medium text-emerald-400 mt-0.5">
                {phase === 'user_kick'
                  ? `Kick · ${activeHomeTaker.shortName}`
                  : phase === 'user_keep'
                    ? `Defend · ${homeGk.shortName}`
                    : phase === 'complete'
                      ? 'Final Score'
                      : 'Shot Taken'}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex flex-col items-end">
                <div className="font-display text-xl font-bold text-white">{awayClub.shortName}</div>
                {renderDots(awayKicks)}
              </div>
              <ClubCrest club={awayClub} size={36} />
            </div>
          </div>

          {/* Interactive Goal Frame Stage */}
          <div className="relative overflow-hidden rounded-xl border border-[#232f3e] bg-[#0b120f] min-h-[420px] select-none">
            <img
              src={MEDIA_ASSETS.penaltySpotlight}
              alt="Goal net view"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0b0f14]/65 via-transparent to-[#0b0f14]/85" />

            {/* Goal Target Overlay Box */}
            <div className="relative z-10 flex flex-col items-center justify-center px-4 py-10 sm:py-14">
              <div className="relative w-full max-w-[660px] aspect-[16/7.4] border-t-[5px] border-x-[5px] border-white/95 bg-white/[0.03] shadow-2xl">
                {/* Subtle net grid */}
                <div
                  className="pointer-events-none absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
                    backgroundSize: '26px 26px',
                  }}
                />

                {/* Goalkeeper Silhouette */}
                <div
                  className="pointer-events-none absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-all duration-300 ease-out"
                  style={{ left: `${keeperPos.x}%`, top: `${keeperPos.y}%` }}
                >
                  <div
                    className="h-7 w-7 rounded-full border-2 border-white"
                    style={{
                      backgroundColor:
                        phase === 'user_keep' ? homeClub.gkColor : awayClub.gkColor,
                    }}
                  />
                  <div
                    className="mt-0.5 h-16 w-12 rounded-t-xl rounded-b-md border-2 border-white/90"
                    style={{
                      backgroundColor:
                        phase === 'user_keep' ? homeClub.gkColor : awayClub.gkColor,
                    }}
                  />
                </div>

                {/* Clickable Target Zones */}
                {(phase === 'user_kick' || phase === 'user_keep') && (
                  <div className="relative z-20 grid h-full w-full grid-cols-3 grid-rows-2">
                    {TARGET_ZONES.map((zone) => (
                      <button
                        key={zone.id}
                        onClick={() =>
                          phase === 'user_kick'
                            ? handleUserShoot(zone)
                            : handleUserDive(zone)
                        }
                        className="group relative flex items-center justify-center border border-white/10 transition-colors hover:bg-emerald-500/20 cursor-crosshair"
                      >
                        <span className="rounded-md bg-[#0b0f14]/80 px-2.5 py-1 text-xs font-medium text-white opacity-70 transition-opacity group-hover:opacity-100 group-hover:bg-emerald-500 group-hover:text-slate-950">
                          {phase === 'user_kick' ? `Shoot ${zone.label}` : `Dive ${zone.label}`}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Animated Football */}
                <div
                  className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ease-out"
                  style={{
                    left: `${ballPos.x}%`,
                    top: `${ballPos.y}%`,
                    transform: `translate(-50%, -50%) scale(${ballPos.scale})`,
                  }}
                >
                  <div className="h-11 w-11 rounded-full bg-white border-2 border-slate-900 shadow-lg flex items-center justify-center">
                    <div className="h-3.5 w-3.5 rounded-full bg-slate-900" />
                  </div>
                </div>
              </div>

              {/* Status & Shot Power Strip */}
              <div className="mt-10 flex w-full max-w-[660px] flex-wrap items-center justify-between gap-4 rounded-lg border border-[#232f3e] bg-[#0b0f14]/90 px-4 py-3">
                <p className="text-sm font-medium text-white">{lastMessage}</p>

                {phase === 'user_kick' && (
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-400">Shot Power</span>
                    <input
                      type="range"
                      min={45}
                      max={100}
                      value={selectedPower}
                      onChange={(e) => setSelectedPower(Number(e.target.value))}
                      className="w-28 accent-emerald-500"
                    />
                    <span className="font-mono text-xs text-emerald-400 tabular-nums w-8">
                      {selectedPower}%
                    </span>
                  </div>
                )}

                {phase === 'complete' && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={startShootout}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Rematch
                    </button>
                    <button
                      onClick={() => setPhase('setup')}
                      className="rounded-lg border border-[#232f3e] px-4 py-2 text-xs font-medium text-slate-200 hover:bg-[#18202c] cursor-pointer"
                    >
                      Change Clubs
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
