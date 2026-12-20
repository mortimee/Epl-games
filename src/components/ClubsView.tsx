import React, { useMemo, useState } from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import { Club, LivePlayerDelta } from '../types/football';
import { EPL_CLUBS } from '../data/eplClubs';
import { getClubPlayers } from '../data/eplPlayers';
import { getMergedPlayerStats } from '../utils/seasonEngine';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';

interface ClubsViewProps {
  playerDeltas: Record<string, LivePlayerDelta>;
  onPlayAsClub: (clubId: string) => void;
  onInspectPlayer: (playerId: string) => void;
}

export const ClubsView: React.FC<ClubsViewProps> = ({
  playerDeltas,
  onPlayAsClub,
  onInspectPlayer,
}) => {
  const [selectedClub, setSelectedClub] = useState<Club | null>(null);
  const [sortBy, setSortBy] = useState<'overall' | 'attack' | 'defense'>('overall');

  const sortedClubs = useMemo(() => {
    return [...EPL_CLUBS].sort((a, b) => {
      if (sortBy === 'attack') return b.attackRating - a.attackRating;
      if (sortBy === 'defense') return b.defenseRating - a.defenseRating;
      return b.overallRating - a.overallRating;
    });
  }, [sortBy]);

  if (selectedClub) {
    const squad = getClubPlayers(selectedClub.id).sort((a, b) => {
      if (a.starter !== b.starter) return a.starter ? -1 : 1;
      const order = { GK: 0, DEF: 1, MID: 2, FWD: 3 };
      return order[a.position] - order[b.position] || b.overall - a.overall;
    });

    return (
      <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6">
        <button
          onClick={() => setSelectedClub(null)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All 20 Clubs
        </button>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-6 border-b border-[#232f3e] pb-6">
          <div className="flex items-center gap-5">
            <ClubCrest club={selectedClub} size={68} />
            <div>
              <div className="text-xs text-slate-400">
                {selectedClub.city} · Founded {selectedClub.founded} · {selectedClub.stadium} ({selectedClub.capacity.toLocaleString()})
              </div>
              <h1 className="mt-1 font-display text-4xl font-bold text-white sm:text-5xl">
                {selectedClub.name}
              </h1>
              <div className="mt-1 text-xs text-slate-300">
                Manager: {selectedClub.manager} · Formation {selectedClub.formation} · {selectedClub.mentality}
                {selectedClub.leagueTitles > 0 ? ` · ${selectedClub.leagueTitles} League Titles` : ''}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-4 text-center">
              {[
                ['ATT', selectedClub.attackRating],
                ['MID', selectedClub.midfieldRating],
                ['DEF', selectedClub.defenseRating],
                ['OVR', selectedClub.overallRating],
              ].map(([lbl, val]) => (
                <div key={String(lbl)}>
                  <div className="font-mono text-[10px] text-slate-400">{lbl}</div>
                  <div
                    className={`font-mono text-2xl font-semibold tabular-nums ${
                      lbl === 'OVR' ? 'text-emerald-400' : 'text-white'
                    }`}
                  >
                    {val}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => onPlayAsClub(selectedClub.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4" />
              Play as {selectedClub.shortName}
            </button>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto rounded-xl border border-[#232f3e] bg-[#121821]">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#232f3e] text-slate-400">
                <th className="py-3 pl-4 pr-2 font-medium w-10">#</th>
                <th className="py-3 px-3 font-medium">Player</th>
                <th className="py-3 px-2 font-medium">Pos</th>
                <th className="py-3 px-2 font-medium">Role</th>
                <th className="py-3 px-2 text-center font-medium">OVR</th>
                <th className="py-3 px-2 text-center font-medium">PAC</th>
                <th className="py-3 px-2 text-center font-medium">SHO</th>
                <th className="py-3 px-2 text-center font-medium">PAS</th>
                <th className="py-3 px-2 text-center font-medium">DRI</th>
                <th className="py-3 px-2 text-center font-medium">DEF</th>
                <th className="py-3 px-2 text-center font-medium">PHY</th>
                <th className="py-3 px-2 text-center font-medium">G</th>
                <th className="py-3 px-2 text-center font-medium">A</th>
                <th className="py-3 pl-2 pr-4 text-right font-medium">Rtg</th>
              </tr>
            </thead>
            <tbody>
              {squad.map((p) => {
                const merged = getMergedPlayerStats(p, playerDeltas);
                return (
                  <tr
                    key={p.id}
                    onClick={() => onInspectPlayer(p.id)}
                    className="border-b border-[#1b2430] last:border-b-0 hover:bg-[#18202c] cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono text-slate-500 tabular-nums">{p.number}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-3">
                        <PlayerAvatar player={p} club={selectedClub} size={30} />
                        <div>
                          <div className="font-medium text-white">{p.name}</div>
                          <div className="text-[11px] text-slate-400">
                            {p.nationality} · Age {p.age} · €{p.marketValueM}M
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 font-mono text-slate-300">{p.detailedPos}</td>
                    <td className="py-2.5 px-2 text-slate-400">{p.starter ? 'XI' : 'Bench'}</td>
                    <td className="py-2.5 px-2 text-center font-mono font-semibold text-emerald-400 tabular-nums">{p.overall}</td>
                    <td className="py-2.5 px-2 text-center font-mono text-slate-300 tabular-nums">{p.attributes.pace}</td>
                    <td className="py-2.5 px-2 text-center font-mono text-slate-300 tabular-nums">{p.attributes.shooting}</td>
                    <td className="py-2.5 px-2 text-center font-mono text-slate-300 tabular-nums">{p.attributes.passing}</td>
                    <td className="py-2.5 px-2 text-center font-mono text-slate-300 tabular-nums">{p.attributes.dribbling}</td>
                    <td className="py-2.5 px-2 text-center font-mono text-slate-300 tabular-nums">{p.attributes.defending}</td>
                    <td className="py-2.5 px-2 text-center font-mono text-slate-300 tabular-nums">{p.attributes.physical}</td>
                    <td className="py-2.5 px-2 text-center font-mono text-white tabular-nums">{merged.goals}</td>
                    <td className="py-2.5 px-2 text-center font-mono text-slate-200 tabular-nums">{merged.assists}</td>
                    <td className="py-2.5 pl-2 pr-4 text-right font-mono text-amber-400 tabular-nums">{merged.avgRating.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#232f3e] pb-6">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Premier League Clubs
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            All 20 clubs with authentic stadiums, formations, tactical styles, and 280 playable players.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[#232f3e] bg-[#121821] p-1">
          {([
            ['overall', 'Overall'],
            ['attack', 'Attack'],
            ['defense', 'Defense'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setSortBy(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                sortBy === key
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {sortedClubs.map((club) => (
          <div
            key={club.id}
            onClick={() => setSelectedClub(club)}
            className="group flex flex-col justify-between rounded-xl border border-[#232f3e] bg-[#121821] p-5 transition-colors hover:border-[#3b4f66] hover:bg-[#161e29] cursor-pointer"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <ClubCrest club={club} size={46} />
                <div className="text-right">
                  <div className="font-mono text-[10px] text-slate-400">OVR</div>
                  <div className="font-mono text-2xl font-semibold text-white tabular-nums">
                    {club.overallRating}
                  </div>
                </div>
              </div>

              <h2 className="mt-4 font-display text-2xl font-bold text-white group-hover:text-emerald-400 transition-colors">
                {club.shortName}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {club.stadium} · {club.formation}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {club.manager} · {club.mentality}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#1e2937] pt-3 text-xs">
              <div className="flex items-center gap-3 font-mono tabular-nums text-slate-300">
                <span>ATT {club.attackRating}</span>
                <span>DEF {club.defenseRating}</span>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onPlayAsClub(club.id);
                }}
                className="text-emerald-400 font-semibold hover:text-emerald-300 cursor-pointer"
              >
                Play →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
