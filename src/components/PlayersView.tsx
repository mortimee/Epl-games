import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Search, X } from 'lucide-react';
import { LivePlayerDelta, Player, Position } from '../types/football';
import { CLUB_BY_ID, EPL_CLUBS } from '../data/eplClubs';
import { EPL_PLAYERS } from '../data/eplPlayers';
import { getMergedPlayerStats } from '../utils/seasonEngine';
import { ClubCrest } from './ClubCrest';
import { AttributeRadar } from './AttributeRadar';
import { PlayerAvatar } from './PlayerAvatar';

interface PlayersViewProps {
  playerDeltas: Record<string, LivePlayerDelta>;
  selectedPlayerId: string | null;
  onSelectPlayer: (playerId: string | null) => void;
}

type SortKey = 'overall' | 'goals' | 'assists' | 'xG' | 'avgRating' | 'pace' | 'shooting' | 'passing' | 'dribbling' | 'defending';

export const PlayersView: React.FC<PlayersViewProps> = ({
  playerDeltas,
  selectedPlayerId,
  onSelectPlayer,
}) => {
  const [query, setQuery] = useState('');
  const [posFilter, setPosFilter] = useState<'ALL' | Position>('ALL');
  const [clubFilter, setClubFilter] = useState<string>('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('overall');
  const [sortAsc, setSortAsc] = useState(false);

  const enriched = useMemo(() => {
    return EPL_PLAYERS.map((p) => ({
      player: p,
      club: CLUB_BY_ID[p.clubId],
      merged: getMergedPlayerStats(p, playerDeltas),
    }));
  }, [playerDeltas]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched
      .filter(({ player, club }) => {
        if (posFilter !== 'ALL' && player.position !== posFilter) return false;
        if (clubFilter !== 'ALL' && player.clubId !== clubFilter) return false;
        if (
          q &&
          !player.name.toLowerCase().includes(q) &&
          !club.name.toLowerCase().includes(q) &&
          !player.nationality.toLowerCase().includes(q) &&
          !player.detailedPos.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const val = (item: typeof a): number => {
          switch (sortKey) {
            case 'goals':
              return item.merged.goals;
            case 'assists':
              return item.merged.assists;
            case 'xG':
              return item.merged.xG;
            case 'avgRating':
              return item.merged.avgRating;
            case 'pace':
              return item.player.attributes.pace;
            case 'shooting':
              return item.player.attributes.shooting;
            case 'passing':
              return item.player.attributes.passing;
            case 'dribbling':
              return item.player.attributes.dribbling;
            case 'defending':
              return item.player.attributes.defending;
            case 'overall':
            default:
              return item.player.overall;
          }
        };
        return sortAsc ? val(a) - val(b) : val(b) - val(a);
      });
  }, [enriched, query, posFilter, clubFilter, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((v) => !v);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const activePlayer: Player | null = useMemo(
    () => (selectedPlayerId ? EPL_PLAYERS.find((p) => p.id === selectedPlayerId) || null : null),
    [selectedPlayerId]
  );

  const activeMerged = activePlayer ? getMergedPlayerStats(activePlayer, playerDeltas) : null;
  const activeClub = activePlayer ? CLUB_BY_ID[activePlayer.clubId] : null;

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6">
      <div className="border-b border-[#232f3e] pb-6">
        <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Player Statistics
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          280 realistic Premier League player profiles. Click any row to inspect attributes, expected goals, and season form.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search player, club, country..."
              className="w-64 rounded-lg border border-[#232f3e] bg-[#121821] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-[#232f3e] bg-[#121821] p-1">
            {(['ALL', 'FWD', 'MID', 'DEF', 'GK'] as const).map((pos) => (
              <button
                key={pos}
                onClick={() => setPosFilter(pos)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  posFilter === pos
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {pos === 'ALL' ? 'All' : pos}
              </button>
            ))}
          </div>

          <select
            value={clubFilter}
            onChange={(e) => setClubFilter(e.target.value)}
            className="rounded-lg border border-[#232f3e] bg-[#121821] px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="ALL">All 20 Clubs</option>
            {EPL_CLUBS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-400 font-mono tabular-nums">
          {filtered.length} players
        </div>
      </div>

      {/* Data Table */}
      <div className="mt-5 overflow-x-auto rounded-xl border border-[#232f3e] bg-[#121821]">
        <table className="w-full min-w-[920px] text-left text-xs">
          <thead>
            <tr className="border-b border-[#232f3e] text-slate-400">
              <th className="py-3 pl-4 pr-3 font-medium">Player</th>
              <th className="py-3 px-2 font-medium">Club</th>
              <th className="py-3 px-2 font-medium">Pos</th>
              {(
                [
                  ['overall', 'OVR'],
                  ['pace', 'PAC'],
                  ['shooting', 'SHO'],
                  ['passing', 'PAS'],
                  ['dribbling', 'DRI'],
                  ['defending', 'DEF'],
                  ['goals', 'G'],
                  ['assists', 'A'],
                  ['xG', 'xG'],
                  ['avgRating', 'Rtg'],
                ] as [SortKey, string][]
              ).map(([key, label]) => (
                <th key={key} className="py-3 px-2 text-center font-medium">
                  <button
                    onClick={() => toggleSort(key)}
                    className={`inline-flex items-center gap-1 hover:text-white cursor-pointer ${
                      sortKey === key ? 'text-emerald-400 font-semibold' : ''
                    }`}
                  >
                    {label}
                    {sortKey === key && <ArrowUpDown className="h-3 w-3" />}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 80).map(({ player, club, merged }) => (
              <tr
                key={player.id}
                onClick={() => onSelectPlayer(player.id)}
                className="border-b border-[#1b2430] last:border-b-0 hover:bg-[#18202c] cursor-pointer transition-colors"
              >
                <td className="py-2.5 pl-4 pr-3">
                  <div className="flex items-center gap-3">
                    <PlayerAvatar player={player} club={club} size={32} />
                    <div>
                      <div className="font-medium text-white">{player.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {player.nationality} · Age {player.age} · {player.preferredFoot} foot
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-2.5 px-2">
                  <div className="flex items-center gap-2">
                    <ClubCrest club={club} size={20} />
                    <span className="text-slate-300">{club.code}</span>
                  </div>
                </td>
                <td className="py-2.5 px-2 font-mono text-slate-300">{player.detailedPos}</td>
                <td className="py-2.5 px-2 text-center font-mono font-semibold text-emerald-400 tabular-nums">
                  {player.overall}
                </td>
                <td className="py-2.5 px-2 text-center font-mono text-slate-300 tabular-nums">{player.attributes.pace}</td>
                <td className="py-2.5 px-2 text-center font-mono text-slate-300 tabular-nums">{player.attributes.shooting}</td>
                <td className="py-2.5 px-2 text-center font-mono text-slate-300 tabular-nums">{player.attributes.passing}</td>
                <td className="py-2.5 px-2 text-center font-mono text-slate-300 tabular-nums">{player.attributes.dribbling}</td>
                <td className="py-2.5 px-2 text-center font-mono text-slate-300 tabular-nums">{player.attributes.defending}</td>
                <td className="py-2.5 px-2 text-center font-mono font-medium text-white tabular-nums">
                  {merged.goals}
                </td>
                <td className="py-2.5 px-2 text-center font-mono text-slate-200 tabular-nums">
                  {merged.assists}
                </td>
                <td className="py-2.5 px-2 text-center font-mono text-slate-400 tabular-nums">
                  {merged.xG.toFixed(1)}
                </td>
                <td className="py-2.5 px-2 text-center font-mono text-amber-400 tabular-nums">
                  {merged.avgRating.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-12 text-center text-sm text-slate-400">
            No players match your current filter.
          </div>
        )}
      </div>

      {/* Scouting Detail Modal */}
      {activePlayer && activeMerged && activeClub && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0f14]/80 p-4 backdrop-blur-sm"
          onClick={() => onSelectPlayer(null)}
        >
          <div
            className="w-full max-w-2xl rounded-xl border border-[#2a3849] bg-[#121821] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#232f3e] pb-4">
              <div className="flex items-center gap-4">
                <PlayerAvatar player={activePlayer} club={activeClub} size={72} />
                <div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <ClubCrest club={activeClub} size={18} />
                    <span>{activeClub.name} · #{activePlayer.number} · {activePlayer.detailedPos}</span>
                  </div>
                  <h2 className="mt-1 font-display text-3xl font-bold text-white">
                    {activePlayer.name}
                  </h2>
                  <div className="mt-0.5 text-xs text-slate-300">
                    {activePlayer.nationality} · Age {activePlayer.age} · {activePlayer.heightCm} cm · {activePlayer.preferredFoot} foot · €{activePlayer.marketValueM}M
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="font-mono text-[10px] text-slate-400">OVERALL</div>
                  <div className="font-mono text-3xl font-semibold text-emerald-400 tabular-nums">
                    {activePlayer.overall}
                  </div>
                </div>
                <button
                  onClick={() => onSelectPlayer(null)}
                  className="rounded-lg border border-[#232f3e] p-2 text-slate-400 hover:text-white cursor-pointer"
                  aria-label="Close player card"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 items-center">
              <AttributeRadar
                attributes={activePlayer.attributes}
                color={activeClub.primaryColor === '#F8FAFC' ? '#10b981' : activeClub.primaryColor}
                size={230}
              />

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs border-b border-[#1b2430] pb-4">
                  <div>
                    <div className="text-slate-400">Appearances</div>
                    <div className="mt-0.5 font-mono text-lg font-semibold text-white tabular-nums">{activeMerged.appearances}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Match Rating</div>
                    <div className="mt-0.5 font-mono text-lg font-semibold text-amber-400 tabular-nums">{activeMerged.avgRating.toFixed(2)}</div>
                  </div>
                  {activePlayer.position === 'GK' ? (
                    <>
                      <div>
                        <div className="text-slate-400">Clean Sheets</div>
                        <div className="mt-0.5 font-mono text-lg font-semibold text-white tabular-nums">{activeMerged.cleanSheets}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Saves</div>
                        <div className="mt-0.5 font-mono text-lg font-semibold text-white tabular-nums">{activeMerged.saves}</div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <div className="text-slate-400">Goals (xG)</div>
                        <div className="mt-0.5 font-mono text-lg font-semibold text-white tabular-nums">
                          {activeMerged.goals}{' '}
                          <span className="text-xs font-normal text-slate-400">({activeMerged.xG})</span>
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Assists (xA)</div>
                        <div className="mt-0.5 font-mono text-lg font-semibold text-white tabular-nums">
                          {activeMerged.assists}{' '}
                          <span className="text-xs font-normal text-slate-400">({activeMerged.xA})</span>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-y-2 text-xs">
                  <span className="text-slate-400">Pass Accuracy</span>
                  <span className="text-right font-mono text-white tabular-nums">{activePlayer.stats.passAccuracy}%</span>
                  <span className="text-slate-400">Tackles / 90</span>
                  <span className="text-right font-mono text-white tabular-nums">{activePlayer.stats.tacklesPer90}</span>
                  <span className="text-slate-400">Interceptions / 90</span>
                  <span className="text-right font-mono text-white tabular-nums">{activePlayer.stats.interceptionsPer90}</span>
                  <span className="text-slate-400">Yellow Cards</span>
                  <span className="text-right font-mono text-white tabular-nums">{activeMerged.yellowCards}</span>
                  {activePlayer.attributes.gk !== undefined && (
                    <>
                      <span className="text-slate-400">GK Reflexes</span>
                      <span className="text-right font-mono text-emerald-400 tabular-nums">{activePlayer.attributes.gk}</span>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-slate-400">Recent Form</span>
                  <div className="flex items-center gap-1 font-mono text-[10px]">
                    {activePlayer.form.map((f, i) => (
                      <span
                        key={i}
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-sm font-semibold ${
                          f === 'W'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : f === 'D'
                              ? 'bg-slate-600/30 text-slate-300'
                              : 'bg-rose-500/20 text-rose-400'
                        }`}
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
