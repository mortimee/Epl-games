import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Play, Tv } from 'lucide-react';
import {
  Difficulty,
  MEDIA_ASSETS,
  MatchConfig,
  MatchLength,
  Mentality,
} from '../types/football';
import { CLUB_BY_ID, EPL_CLUBS } from '../data/eplClubs';
import { EPL_PLAYERS, getClubStartingXI } from '../data/eplPlayers';
import { PLAYER_PORTRAITS } from '../data/playerPortraits';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';
import { PWAInstallButton } from './PWAInstallButton';

interface MatchHubViewProps {
  defaultHomeId: string;
  onStartMatch: (config: MatchConfig) => void;
  onOpenSeason: () => void;
  onOpenPenalties: () => void;
  onInspectPlayer: (playerId: string) => void;
}

const FEATURED_DERBIES: [string, string, string][] = [
  ['ars', 'liv', 'Title Clash'],
  ['mci', 'mun', 'Manchester Derby'],
  ['tot', 'ars', 'North London Derby'],
  ['new', 'avl', 'Top-Four Battle'],
];

export const MatchHubView: React.FC<MatchHubViewProps> = ({
  defaultHomeId,
  onStartMatch,
  onOpenSeason,
  onOpenPenalties,
  onInspectPlayer,
}) => {
  const [homeId, setHomeId] = useState(defaultHomeId);
  const [awayId, setAwayId] = useState(defaultHomeId === 'mci' ? 'ars' : 'mci');
  const [difficulty, setDifficulty] = useState<Difficulty>('Pro');
  const [matchLength, setMatchLength] = useState<MatchLength>(3);
  const [mentality, setMentality] = useState<Mentality>(
    CLUB_BY_ID[defaultHomeId]?.mentality || 'Balanced'
  );

  const homeClub = CLUB_BY_ID[homeId] || EPL_CLUBS[0];
  const awayClub = CLUB_BY_ID[awayId] || EPL_CLUBS[1];

  const homeStars = useMemo(
    () =>
      getClubStartingXI(homeClub.id)
        .sort((a, b) => b.overall - a.overall)
        .slice(0, 3),
    [homeClub.id]
  );

  const awayStars = useMemo(
    () =>
      getClubStartingXI(awayClub.id)
        .sort((a, b) => b.overall - a.overall)
        .slice(0, 3),
    [awayClub.id]
  );

  const swapClubs = () => {
    const prevHome = homeId;
    setHomeId(awayId);
    setAwayId(prevHome);
    setMentality(CLUB_BY_ID[awayId]?.mentality || 'Balanced');
  };

  const launch = (startAsSim: boolean) => {
    onStartMatch({
      homeClubId: homeId,
      awayClubId: awayId,
      difficulty,
      matchLength,
      mode: 'friendly',
      startAsSim,
      mentality,
    });
  };

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8">
      {/* Full-Width Stadium Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-[#232f3e] min-h-[420px] sm:min-h-[460px] flex flex-col justify-end">
        <img
          src={MEDIA_ASSETS.stadiumHero}
          alt="English Premier League stadium at twilight under glowing floodlights"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f14] via-[#0b0f14]/65 to-[#0b0f14]/25" />

        <div className="relative z-10 grid grid-cols-1 gap-8 p-6 sm:p-10 lg:grid-cols-12 items-end">
          <div className="lg:col-span-7">
            <div className="text-xs font-medium text-emerald-400">
              English Premier League · 20 Clubs · 280 Realistic Players
            </div>
            <h1 className="mt-2 font-display text-5xl font-bold leading-[0.98] tracking-tight text-white sm:text-6xl">
              Step onto the pitch at {homeClub.stadium}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
              Play live 11-a-side Premier League matches driven by real player pace, shooting, passing, and goalkeeper ratings—or guide your club through a 38-matchday season.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                onClick={() => launch(false)}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                Kickoff Match
              </button>
              <button
                onClick={() => launch(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-[#0b0f14]/70 px-5 py-3 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-[#18202c] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Tv className="h-4 w-4" />
                Watch AI Sim
              </button>
              <PWAInstallButton variant="hero" />
            </div>
          </div>

          {/* Matchup Selector Panel */}
          <div className="lg:col-span-5 rounded-xl border border-white/15 bg-[#0e141c]/90 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col items-center gap-1.5 flex-1">
                <ClubCrest club={homeClub} size={44} />
                <select
                  value={homeId}
                  onChange={(e) => {
                    const next = e.target.value;
                    setHomeId(next);
                    if (next === awayId) {
                      setAwayId(EPL_CLUBS.find((c) => c.id !== next)?.id || 'ars');
                    }
                    setMentality(CLUB_BY_ID[next]?.mentality || 'Balanced');
                  }}
                  aria-label="Home club"
                  className="w-full rounded-md border border-[#2a3849] bg-[#121821] px-2 py-1.5 text-center text-xs font-medium text-white focus:border-emerald-500 focus:outline-none"
                >
                  {EPL_CLUBS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.shortName} ({c.overallRating})
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={swapClubs}
                className="rounded-lg border border-[#2a3849] bg-[#121821] p-2 text-slate-300 hover:text-white cursor-pointer shrink-0"
                title="Swap home and away"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>

              <div className="flex flex-col items-center gap-1.5 flex-1">
                <ClubCrest club={awayClub} size={44} />
                <select
                  value={awayId}
                  onChange={(e) => setAwayId(e.target.value)}
                  aria-label="Away club"
                  className="w-full rounded-md border border-[#2a3849] bg-[#121821] px-2 py-1.5 text-center text-xs font-medium text-white focus:border-emerald-500 focus:outline-none"
                >
                  {EPL_CLUBS.filter((c) => c.id !== homeId).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.shortName} ({c.overallRating})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Settings Row */}
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-xs">
              <div>
                <div className="text-[11px] text-slate-400 mb-1.5">Difficulty</div>
                <div className="flex gap-1">
                  {(['Amateur', 'Pro', 'World Class'] as Difficulty[]).map((d) => (
                    <button
                      key={d}
                      onClick={() => setDifficulty(d)}
                      className={`flex-1 rounded py-1.5 text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        difficulty === d
                          ? 'bg-emerald-500 text-slate-950 font-semibold'
                          : 'bg-[#18202c] text-slate-300 hover:text-white'
                      }`}
                    >
                      {d === 'World Class' ? 'WC' : d}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400 mb-1.5">Match Length</div>
                <div className="flex gap-1">
                  {([2, 3, 5] as MatchLength[]).map((len) => (
                    <button
                      key={len}
                      onClick={() => setMatchLength(len)}
                      className={`flex-1 rounded py-1.5 font-mono text-[10px] font-medium transition-colors cursor-pointer ${
                        matchLength === len
                          ? 'bg-emerald-500 text-slate-950 font-semibold'
                          : 'bg-[#18202c] text-slate-300 hover:text-white'
                      }`}
                    >
                      {len}m
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Premier League Star Faces */}
      <section className="mt-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Featured Stars</h2>
            <p className="text-xs text-slate-400 mt-0.5">Select any player to view full attributes and season statistics</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Object.keys(PLAYER_PORTRAITS).map((playerId) => {
            const p = EPL_PLAYERS.find((pl) => pl.id === playerId);
            if (!p) return null;
            const c = CLUB_BY_ID[p.clubId];
            return (
              <button
                key={p.id}
                onClick={() => onInspectPlayer(p.id)}
                className="group overflow-hidden rounded-xl border border-[#232f3e] bg-[#121821] text-left transition-colors hover:border-emerald-500/50 cursor-pointer"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-[#18202c]">
                  <img
                    src={PLAYER_PORTRAITS[p.id]}
                    alt={`${p.name} portrait`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f14] via-transparent to-transparent" />
                  <span className="absolute bottom-2 right-2 font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                    {p.overall}
                  </span>
                </div>
                <div className="p-3">
                  <div className="truncate text-sm font-semibold text-white group-hover:text-emerald-400 transition-colors">
                    {p.shortName}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                    {c.shortName} · {p.detailedPos}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Key Matchup Stars Comparison */}
      <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[
          { club: homeClub, stars: homeStars, side: 'Home' },
          { club: awayClub, stars: awayStars, side: 'Away' },
        ].map(({ club, stars, side }) => (
          <div key={side} className="rounded-xl border border-[#232f3e] bg-[#121821] p-5">
            <div className="flex items-center justify-between border-b border-[#1b2430] pb-3">
              <div className="flex items-center gap-3">
                <ClubCrest club={club} size={32} />
                <div>
                  <h2 className="font-display text-2xl font-bold text-white leading-none">
                    {club.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    {side} · {club.formation} · {club.manager}
                  </p>
                </div>
              </div>
              <div className="font-mono text-xs text-slate-300 tabular-nums">
                ATT {club.attackRating} · MID {club.midfieldRating} · DEF {club.defenseRating}
              </div>
            </div>

            <div className="mt-3 divide-y divide-[#1b2430]">
              {stars.map((p) => (
                <button
                  key={p.id}
                  onClick={() => onInspectPlayer(p.id)}
                  className="flex w-full items-center justify-between py-2.5 text-left text-xs hover:bg-[#18202c] px-2 -mx-2 rounded transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <PlayerAvatar player={p} club={club} size={34} />
                    <div>
                      <div className="font-medium text-white">{p.name}</div>
                      <div className="text-[11px] text-slate-400">
                        #{p.number} · {p.detailedPos}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 font-mono tabular-nums">
                    <span className="text-slate-400">
                      {p.stats.goals}G {p.stats.assists}A
                    </span>
                    <span className="font-semibold text-emerald-400">{p.overall}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Featured Rivalries & Game Modes */}
      <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="font-display text-2xl font-bold text-white">Featured Fixtures</h2>
          <p className="text-xs text-slate-400 mt-0.5">Instant kickoff for iconic English Premier League matchups</p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {FEATURED_DERBIES.map(([hId, aId, title]) => {
              const h = CLUB_BY_ID[hId];
              const a = CLUB_BY_ID[aId];
              return (
                <button
                  key={`${hId}-${aId}`}
                  onClick={() =>
                    onStartMatch({
                      homeClubId: hId,
                      awayClubId: aId,
                      difficulty,
                      matchLength,
                      mode: 'friendly',
                      mentality: h.mentality,
                    })
                  }
                  className="group flex flex-col justify-between rounded-xl border border-[#232f3e] bg-[#121821] p-4 text-left transition-colors hover:border-emerald-500/50 hover:bg-[#161f2b] cursor-pointer"
                >
                  <div className="text-xs text-slate-400">{title} · {h.stadium}</div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <ClubCrest club={h} size={28} />
                      <span className="font-display text-lg font-bold text-white">{h.code}</span>
                    </div>
                    <span className="font-mono text-xs text-slate-500">vs</span>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-lg font-bold text-white">{a.code}</span>
                      <ClubCrest club={a} size={28} />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-1 gap-3">
          <h2 className="font-display text-2xl font-bold text-white">Game Modes</h2>
          <p className="text-xs text-slate-400 -mt-2.5">Beyond quick kickoff</p>

          <button
            onClick={onOpenSeason}
            className="group relative overflow-hidden rounded-xl border border-[#232f3e] p-5 text-left min-h-[118px] cursor-pointer"
          >
            <img
              src={MEDIA_ASSETS.pitchOverhead}
              alt="Premier League pitch center circle"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-35 transition-transform duration-300 group-hover:scale-105"
            />
            <div className="relative z-10">
              <div className="font-display text-2xl font-bold text-white">38-Match Season</div>
              <p className="mt-1 text-xs text-slate-300 max-w-xs">
                Compete for the Premier League title with live standings, fixtures, and dynamic Golden Boot races.
              </p>
            </div>
          </button>

          <button
            onClick={onOpenPenalties}
            className="group relative overflow-hidden rounded-xl border border-[#232f3e] p-5 text-left min-h-[118px] cursor-pointer"
          >
            <img
              src={MEDIA_ASSETS.penaltySpotlight}
              alt="Floodlit penalty spot"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-40 transition-transform duration-300 group-hover:scale-105"
            />
            <div className="relative z-10">
              <div className="font-display text-2xl font-bold text-white">Penalty Shootout</div>
              <p className="mt-1 text-xs text-slate-300 max-w-xs">
                Step up to the spot against Premier League goalkeepers in alternating five-kick shootouts.
              </p>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
};
