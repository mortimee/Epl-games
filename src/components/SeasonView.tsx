import React, { useMemo, useState } from 'react';
import { FastForward, Play, RotateCcw } from 'lucide-react';
import {
  Fixture,
  MEDIA_ASSETS,
  MatchConfig,
  SeasonSave,
} from '../types/football';
import { CLUB_BY_ID, EPL_CLUBS } from '../data/eplClubs';
import { EPL_PLAYERS } from '../data/eplPlayers';
import { getMergedPlayerStats, sortStandings } from '../utils/seasonEngine';
import { ClubCrest } from './ClubCrest';
import { PlayerAvatar } from './PlayerAvatar';

interface SeasonViewProps {
  season: SeasonSave;
  onPlayFixture: (fixture: Fixture, config: Partial<MatchConfig>) => void;
  onSimulateMatchday: () => void;
  onStartNewSeason: (clubId: string) => void;
  onInspectPlayer: (playerId: string) => void;
}

export const SeasonView: React.FC<SeasonViewProps> = ({
  season,
  onPlayFixture,
  onSimulateMatchday,
  onStartNewSeason,
  onInspectPlayer,
}) => {
  const [selectedTab, setSelectedTab] = useState<'table' | 'fixtures' | 'leaders'>('table');
  const [browseMd, setBrowseMd] = useState<number>(Math.min(38, season.currentMatchday));
  const [resetPickerOpen, setResetPickerOpen] = useState(false);
  const [nextClubId, setNextClubId] = useState(season.userClubId);

  const userClub = CLUB_BY_ID[season.userClubId] || EPL_CLUBS[0];
  const table = useMemo(() => sortStandings(season.standings), [season.standings]);
  const userRank = table.findIndex((r) => r.clubId === userClub.id) + 1;

  const currentMdFixtures = useMemo(
    () => season.fixtures.filter((f) => f.matchday === Math.min(38, season.currentMatchday)),
    [season.fixtures, season.currentMatchday]
  );

  const userNextFixture = useMemo(
    () =>
      currentMdFixtures.find(
        (f) =>
          !f.played && (f.homeClubId === season.userClubId || f.awayClubId === season.userClubId)
      ),
    [currentMdFixtures, season.userClubId]
  );

  const browsedFixtures = useMemo(
    () => season.fixtures.filter((f) => f.matchday === browseMd),
    [season.fixtures, browseMd]
  );

  const topScorers = useMemo(() => {
    return EPL_PLAYERS.map((p) => ({
      player: p,
      merged: getMergedPlayerStats(p, season.playerDeltas),
    }))
      .sort((a, b) => b.merged.goals - a.merged.goals || b.merged.assists - a.merged.assists)
      .slice(0, 12);
  }, [season.playerDeltas]);

  const topAssists = useMemo(() => {
    return EPL_PLAYERS.map((p) => ({
      player: p,
      merged: getMergedPlayerStats(p, season.playerDeltas),
    }))
      .sort((a, b) => b.merged.assists - a.merged.assists || b.merged.goals - a.merged.goals)
      .slice(0, 12);
  }, [season.playerDeltas]);

  const champion = season.currentMatchday > 38 ? CLUB_BY_ID[table[0]?.clubId] : null;

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6">
      {/* Season Header Split with Trophy Photography */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch border-b border-[#232f3e] pb-8">
        <div className="lg:col-span-8 flex flex-col justify-between gap-6">
          <div>
            <div className="text-xs text-emerald-400 font-medium">
              Premier League Campaign · {season.currentMatchday > 38 ? 'Season Complete' : `Matchday ${season.currentMatchday} of 38`}
            </div>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
              {champion
                ? `${champion.name} Lift the Trophy`
                : `${userClub.name} Season`}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Play your weekly fixture live or simulate the matchday. Every goal, assist, clean sheet, and rating updates player leaderboards across all 20 clubs.
            </p>
          </div>

          {/* Active User Next Fixture Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#232f3e] bg-[#121821] p-5">
            {userNextFixture ? (
              <>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2.5">
                    <ClubCrest club={CLUB_BY_ID[userNextFixture.homeClubId]} size={36} />
                    <span className="font-display text-xl font-bold text-white">
                      {CLUB_BY_ID[userNextFixture.homeClubId].shortName}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-slate-500">vs</span>
                  <div className="flex items-center gap-2.5">
                    <span className="font-display text-xl font-bold text-white">
                      {CLUB_BY_ID[userNextFixture.awayClubId].shortName}
                    </span>
                    <ClubCrest club={CLUB_BY_ID[userNextFixture.awayClubId]} size={36} />
                  </div>
                  <span className="hidden text-xs text-slate-400 md:inline">
                    · {CLUB_BY_ID[userNextFixture.homeClubId].stadium}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => onPlayFixture(userNextFixture, { startAsSim: false })}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Play Match
                  </button>
                  <button
                    onClick={onSimulateMatchday}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2a3849] bg-[#18202c] px-4 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#222d3d] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FastForward className="h-3.5 w-3.5" />
                    Sim Matchday
                  </button>
                </div>
              </>
            ) : (
              <div className="flex w-full flex-wrap items-center justify-between gap-4">
                <div className="text-sm text-slate-300">
                  {season.currentMatchday > 38
                    ? `Season finished. ${userClub.name} placed #${userRank} with ${season.standings[userClub.id]?.points ?? 0} points.`
                    : `All Matchday ${season.currentMatchday} fixtures ready to simulate.`}
                </div>
                {season.currentMatchday <= 38 ? (
                  <button
                    onClick={onSimulateMatchday}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                  >
                    <FastForward className="h-3.5 w-3.5" />
                    Advance Matchday
                  </button>
                ) : (
                  <button
                    onClick={() => setResetPickerOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    New Season
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 4-column Season KPI Strip */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 border-t border-[#1b2430] pt-4">
            <div>
              <div className="text-xs text-slate-400">League Position</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                #{userRank || 1}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Points</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
                {season.standings[userClub.id]?.points ?? 0}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Matches Played</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                {season.standings[userClub.id]?.played ?? 0} / 38
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Goal Difference</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                {(season.standings[userClub.id]?.gd ?? 0) > 0
                  ? `+${season.standings[userClub.id]?.gd}`
                  : season.standings[userClub.id]?.gd ?? 0}
              </div>
            </div>
          </div>
        </div>

        {/* Trophy Image Panel */}
        <div className="lg:col-span-4 relative overflow-hidden rounded-xl border border-[#232f3e] min-h-[260px]">
          <img
            src={MEDIA_ASSETS.trophyShowcase}
            alt="Premier League championship trophy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f14]/90 via-transparent to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-4">
            <div className="text-xs text-slate-300">
              Current Leader:{' '}
              <strong className="text-white">
                {CLUB_BY_ID[table[0]?.clubId]?.shortName}
              </strong>
            </div>
            <button
              onClick={() => setResetPickerOpen((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-[#0b0f14]/80 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              New Season
            </button>
          </div>
        </div>
      </div>

      {/* New Season Club Picker Drawer */}
      {resetPickerOpen && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#2a3849] bg-[#121821] p-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-slate-300">Choose club for a fresh 38-match season:</span>
            <select
              value={nextClubId}
              onChange={(e) => setNextClubId(e.target.value)}
              className="rounded-lg border border-[#2a3849] bg-[#0b0f14] px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            >
              {EPL_CLUBS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.overallRating} OVR)
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onStartNewSeason(nextClubId);
                setBrowseMd(1);
                setResetPickerOpen(false);
              }}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
            >
              Start Fresh Season
            </button>
            <button
              onClick={() => setResetPickerOpen(false)}
              className="rounded-lg border border-[#232f3e] px-3 py-2 text-xs text-slate-300 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Segmented Navigation Tabs */}
      <div className="mt-6 flex items-center gap-1 rounded-lg bg-[#121821] p-1 w-fit border border-[#232f3e]">
        {([
          ['table', 'League Table'],
          ['fixtures', 'Fixtures'],
          ['leaders', 'Stat Leaders'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setSelectedTab(key)}
            className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedTab === key
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {selectedTab === 'table' && (
        <div className="mt-5 overflow-x-auto rounded-xl border border-[#232f3e] bg-[#121821]">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#232f3e] text-slate-400">
                <th className="py-3 pl-4 pr-2 font-medium w-10">Pos</th>
                <th className="py-3 px-3 font-medium">Club</th>
                <th className="py-3 px-2.5 text-center font-medium">MP</th>
                <th className="py-3 px-2.5 text-center font-medium">W</th>
                <th className="py-3 px-2.5 text-center font-medium">D</th>
                <th className="py-3 px-2.5 text-center font-medium">L</th>
                <th className="py-3 px-2.5 text-center font-medium">GF</th>
                <th className="py-3 px-2.5 text-center font-medium">GA</th>
                <th className="py-3 px-2.5 text-center font-medium">GD</th>
                <th className="py-3 px-3 text-center font-semibold text-white">Pts</th>
                <th className="py-3 pl-2 pr-4 text-right font-medium">Form</th>
              </tr>
            </thead>
            <tbody>
              {table.map((row, idx) => {
                const club = CLUB_BY_ID[row.clubId];
                const isUser = row.clubId === season.userClubId;
                const pos = idx + 1;
                return (
                  <tr
                    key={row.clubId}
                    className={`border-b border-[#1b2430] last:border-b-0 transition-colors ${
                      isUser ? 'bg-emerald-500/10' : 'hover:bg-[#18202c]'
                    }`}
                  >
                    <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-slate-300">
                      <span
                        className={
                          pos <= 4
                            ? 'text-emerald-400 font-semibold'
                            : pos >= 18
                              ? 'text-rose-400 font-semibold'
                              : 'text-slate-400'
                        }
                      >
                        {pos}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2.5">
                        <ClubCrest club={club} size={22} />
                        <span className={`font-medium ${isUser ? 'text-white font-semibold' : 'text-slate-200'}`}>
                          {club.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 text-center font-mono text-slate-300 tabular-nums">{row.played}</td>
                    <td className="py-2.5 px-2.5 text-center font-mono text-slate-300 tabular-nums">{row.won}</td>
                    <td className="py-2.5 px-2.5 text-center font-mono text-slate-300 tabular-nums">{row.drawn}</td>
                    <td className="py-2.5 px-2.5 text-center font-mono text-slate-300 tabular-nums">{row.lost}</td>
                    <td className="py-2.5 px-2.5 text-center font-mono text-slate-300 tabular-nums">{row.gf}</td>
                    <td className="py-2.5 px-2.5 text-center font-mono text-slate-300 tabular-nums">{row.ga}</td>
                    <td className="py-2.5 px-2.5 text-center font-mono text-slate-300 tabular-nums">
                      {row.gd > 0 ? `+${row.gd}` : row.gd}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-sm font-semibold text-white tabular-nums">
                      {row.points}
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right">
                      <div className="inline-flex items-center gap-1 font-mono text-[10px]">
                        {row.form.length === 0 ? (
                          <span className="text-slate-600">—</span>
                        ) : (
                          row.form.map((f, i) => (
                            <span
                              key={i}
                              className={`inline-flex h-4 w-4 items-center justify-center rounded-sm font-semibold ${
                                f === 'W'
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : f === 'D'
                                    ? 'bg-slate-600/30 text-slate-300'
                                    : 'bg-rose-500/20 text-rose-400'
                              }`}
                            >
                              {f}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="flex flex-wrap items-center gap-6 px-4 py-3 text-[11px] text-slate-500 border-t border-[#1b2430]">
            <span>1–4: Champions League qualification</span>
            <span>·</span>
            <span>18–20: Relegation zone</span>
          </div>
        </div>
      )}

      {selectedTab === 'fixtures' && (
        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                disabled={browseMd <= 1}
                onClick={() => setBrowseMd((m) => Math.max(1, m - 1))}
                className="rounded-lg border border-[#232f3e] bg-[#121821] px-3 py-1.5 text-xs text-slate-200 hover:bg-[#18202c] disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span className="font-display text-xl font-bold text-white px-2">
                Matchday {browseMd}
              </span>
              <button
                disabled={browseMd >= 38}
                onClick={() => setBrowseMd((m) => Math.min(38, m + 1))}
                className="rounded-lg border border-[#232f3e] bg-[#121821] px-3 py-1.5 text-xs text-slate-200 hover:bg-[#18202c] disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
            <span className="text-xs text-slate-400">
              {browseMd === season.currentMatchday ? 'Active Matchday' : browseMd < season.currentMatchday ? 'Completed' : 'Upcoming'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {browsedFixtures.map((fx) => {
              const home = CLUB_BY_ID[fx.homeClubId];
              const away = CLUB_BY_ID[fx.awayClubId];
              const isUserGame =
                fx.homeClubId === season.userClubId || fx.awayClubId === season.userClubId;
              return (
                <div
                  key={fx.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 ${
                    isUserGame
                      ? 'border-emerald-500/40 bg-emerald-500/5'
                      : 'border-[#232f3e] bg-[#121821]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <ClubCrest club={home} size={26} />
                    <span className="truncate text-sm font-medium text-white">{home.shortName}</span>
                  </div>

                  <div className="px-3 text-center shrink-0">
                    {fx.played ? (
                      <span className="font-mono text-base font-semibold text-white tabular-nums">
                        {fx.homeGoals} – {fx.awayGoals}
                      </span>
                    ) : (
                      <span className="font-mono text-xs text-slate-500">vs</span>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2.5 min-w-0 flex-1">
                    <span className="truncate text-sm font-medium text-white text-right">
                      {away.shortName}
                    </span>
                    <ClubCrest club={away} size={26} />
                  </div>

                  {!fx.played && browseMd === season.currentMatchday && (
                    <button
                      onClick={() => onPlayFixture(fx, { startAsSim: false })}
                      className="ml-2 rounded-md bg-[#18202c] border border-[#2a3849] px-2.5 py-1.5 text-[11px] font-medium text-emerald-400 hover:bg-emerald-500 hover:text-slate-950 transition-colors cursor-pointer shrink-0"
                    >
                      Play
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {selectedTab === 'leaders' && (
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#232f3e] bg-[#121821] p-5">
            <h2 className="font-display text-2xl font-bold text-white">Golden Boot Race</h2>
            <p className="text-xs text-slate-400 mt-0.5">Baseline season goals plus your live campaign matches</p>
            <div className="mt-4 divide-y divide-[#1b2430]">
              {topScorers.map(({ player, merged }, i) => {
                const club = CLUB_BY_ID[player.clubId];
                return (
                  <button
                    key={player.id}
                    onClick={() => onInspectPlayer(player.id)}
                    className="flex w-full items-center justify-between py-2.5 text-left text-xs hover:bg-[#18202c] px-2 -mx-2 rounded transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-slate-500 w-5 tabular-nums">{i + 1}</span>
                      <PlayerAvatar player={player} club={club} size={30} />
                      <div className="min-w-0">
                        <div className="truncate font-medium text-white">{player.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {club.shortName} · {player.detailedPos} · {merged.xG} xG
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <span className="text-sm font-semibold text-white">{merged.goals}</span>
                      {merged.liveGoals > 0 && (
                        <span className="ml-1.5 text-[10px] text-emerald-400">+{merged.liveGoals}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[#232f3e] bg-[#121821] p-5">
            <h2 className="font-display text-2xl font-bold text-white">Playmaker Assists</h2>
            <p className="text-xs text-slate-400 mt-0.5">Total assists and expected assists across the Premier League</p>
            <div className="mt-4 divide-y divide-[#1b2430]">
              {topAssists.map(({ player, merged }, i) => {
                const club = CLUB_BY_ID[player.clubId];
                return (
                  <button
                    key={player.id}
                    onClick={() => onInspectPlayer(player.id)}
                    className="flex w-full items-center justify-between py-2.5 text-left text-xs hover:bg-[#18202c] px-2 -mx-2 rounded transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-slate-500 w-5 tabular-nums">{i + 1}</span>
                      <PlayerAvatar player={player} club={club} size={30} />
                      <div className="min-w-0">
                        <div className="truncate font-medium text-white">{player.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {club.shortName} · {player.detailedPos} · {merged.xA} xA
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <span className="text-sm font-semibold text-white">{merged.assists}</span>
                      {merged.liveAssists > 0 && (
                        <span className="ml-1.5 text-[10px] text-emerald-400">+{merged.liveAssists}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
