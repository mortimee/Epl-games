import {
  Fixture,
  LivePlayerDelta,
  MatchResult,
  Player,
  SeasonSave,
  StandingRow,
} from '../types/football';
import { EPL_CLUBS, CLUB_BY_ID } from '../data/eplClubs';
import { EPL_PLAYERS, getClubPlayers } from '../data/eplPlayers';

// Generates a balanced 38-matchday double round-robin schedule using the circle method
export function generateSeasonFixtures(): Fixture[] {
  const teamIds = EPL_CLUBS.map((c) => c.id);
  const n = teamIds.length; // 20
  const halfRounds = n - 1; // 19
  const matchesPerRound = n / 2; // 10

  // Deterministic slight shuffle so matchdays feel lively
  const list = [...teamIds];
  const fixtures: Fixture[] = [];

  for (let round = 0; round < halfRounds; round++) {
    for (let i = 0; i < matchesPerRound; i++) {
      const home = list[i];
      const away = list[n - 1 - i];
      const swap = (round + i) % 2 === 1;
      const firstHome = swap ? away : home;
      const firstAway = swap ? home : away;

      fixtures.push({
        id: `md-${round + 1}-${i + 1}`,
        matchday: round + 1,
        homeClubId: firstHome,
        awayClubId: firstAway,
        played: false,
      });

      fixtures.push({
        id: `md-${round + 1 + halfRounds}-${i + 1}`,
        matchday: round + 1 + halfRounds,
        homeClubId: firstAway,
        awayClubId: firstHome,
        played: false,
      });
    }
    // Rotate all teams except index 0
    const last = list.pop()!;
    list.splice(1, 0, last);
  }

  return fixtures.sort((a, b) => a.matchday - b.matchday || a.id.localeCompare(b.id));
}

export function createInitialStandings(): Record<string, StandingRow> {
  const standings: Record<string, StandingRow> = {};
  for (const club of EPL_CLUBS) {
    standings[club.id] = {
      clubId: club.id,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      points: 0,
      form: [],
    };
  }
  return standings;
}

export function createNewSeason(
  userClubId: string,
  difficulty: SeasonSave['difficulty'] = 'Pro',
  matchLength: SeasonSave['matchLength'] = 3
): SeasonSave {
  return {
    userClubId,
    currentMatchday: 1,
    fixtures: generateSeasonFixtures(),
    standings: createInitialStandings(),
    playerDeltas: {},
    recentResults: [],
    difficulty,
    matchLength,
  };
}

export function sortStandings(standings: Record<string, StandingRow>): StandingRow[] {
  return Object.values(standings).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return (CLUB_BY_ID[a.clubId]?.name || '').localeCompare(
      CLUB_BY_ID[b.clubId]?.name || ''
    );
  });
}

function weightedRandomPlayer(players: Player[], positionWeight: (p: Player) => number): Player {
  const pool = players.filter((p) => p.starter);
  const active = pool.length > 0 ? pool : players;
  const weights = active.map((p) => Math.max(0.2, positionWeight(p)));
  const total = weights.reduce((s, w) => s + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < active.length; i++) {
    r -= weights[i];
    if (r <= 0) return active[i];
  }
  return active[0];
}

function poisson(lambda: number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= Math.random();
  } while (p > L);
  return k - 1;
}

// Simulates an EPL fixture realistically using club attack/midfield/defense ratings and home advantage
export function simulateQuickFixture(
  homeClubId: string,
  awayClubId: string,
  matchday?: number
): MatchResult {
  const home = CLUB_BY_ID[homeClubId];
  const away = CLUB_BY_ID[awayClubId];
  const homePlayers = getClubPlayers(homeClubId);
  const awayPlayers = getClubPlayers(awayClubId);

  const homeAdv = 0.28;
  const homeLambda = Math.max(
    0.45,
    1.35 + (home.attackRating - away.defenseRating) * 0.055 + (home.midfieldRating - away.midfieldRating) * 0.025 + homeAdv
  );
  const awayLambda = Math.max(
    0.35,
    1.22 + (away.attackRating - home.defenseRating) * 0.055 + (away.midfieldRating - home.midfieldRating) * 0.025
  );

  const homeGoals = Math.min(6, poisson(homeLambda));
  const awayGoals = Math.min(6, poisson(awayLambda));

  const events: MatchResult['events'] = [];
  const playerContributions: MatchResult['playerContributions'] = {};

  const ensureContrib = (p: Player) => {
    if (!playerContributions[p.id]) {
      playerContributions[p.id] = {
        playerId: p.id,
        clubId: p.clubId,
        goals: 0,
        assists: 0,
        shots: 0,
        saves: 0,
        passesCompleted: Math.round(18 + p.attributes.passing * 0.45 + Math.random() * 16),
        tacklesWon: p.position === 'DEF' || p.position === 'MID' ? Math.floor(Math.random() * 4) : 0,
        yellowCards: 0,
        rating: Number((6.2 + Math.random() * 1.1).toFixed(1)),
      };
    }
    return playerContributions[p.id];
  };

  for (const p of [...homePlayers.filter((x) => x.starter), ...awayPlayers.filter((x) => x.starter)]) {
    ensureContrib(p);
  }

  const pickScorer = (players: Player[]) =>
    weightedRandomPlayer(players, (p) => {
      const posFactor =
        p.position === 'FWD' ? 4.8 : p.position === 'MID' ? 2.1 : p.position === 'DEF' ? 0.5 : 0.01;
      return posFactor * Math.pow(p.attributes.shooting / 75, 2.2);
    });

  const pickAssister = (players: Player[], scorerId: string) =>
    weightedRandomPlayer(
      players.filter((p) => p.id !== scorerId),
      (p) => {
        const posFactor =
          p.position === 'MID' ? 3.5 : p.position === 'FWD' ? 2.4 : p.position === 'DEF' ? 1.1 : 0.05;
        return posFactor * Math.pow(p.attributes.passing / 75, 2.1);
      }
    );

  const addGoals = (count: number, clubId: string, players: Player[]) => {
    for (let i = 0; i < count; i++) {
      const minute = Math.max(2, Math.min(90, Math.floor(Math.random() * 89) + 1));
      const scorer = pickScorer(players);
      const hasAssist = Math.random() < 0.74;
      const assister = hasAssist ? pickAssister(players, scorer.id) : undefined;
      const sc = ensureContrib(scorer);
      sc.goals += 1;
      sc.shots += 1 + Math.floor(Math.random() * 2);
      sc.rating = Math.min(9.8, Number((sc.rating + 1.05).toFixed(1)));
      if (assister) {
        const ac = ensureContrib(assister);
        ac.assists += 1;
        ac.rating = Math.min(9.6, Number((ac.rating + 0.65).toFixed(1)));
      }
      events.push({
        id: `sim-g-${clubId}-${i}-${minute}`,
        minute,
        type: 'goal',
        teamId: clubId,
        playerName: scorer.shortName,
        secondaryPlayerName: assister?.shortName,
        note: assister ? `Assisted by ${assister.shortName}` : 'Unassisted finish',
      });
    }
  };

  addGoals(homeGoals, homeClubId, homePlayers);
  addGoals(awayGoals, awayClubId, awayPlayers);

  // GK saves
  const homeGk = homePlayers.find((p) => p.position === 'GK') || homePlayers[0];
  const awayGk = awayPlayers.find((p) => p.position === 'GK') || awayPlayers[0];
  const homeShots = Math.max(homeGoals + 2, Math.round(homeLambda * 6.4 + Math.random() * 4));
  const awayShots = Math.max(awayGoals + 1, Math.round(awayLambda * 6.2 + Math.random() * 4));
  const homeOnTarget = Math.min(homeShots, homeGoals + 1 + Math.floor(Math.random() * 4));
  const awayOnTarget = Math.min(awayShots, awayGoals + 1 + Math.floor(Math.random() * 4));

  ensureContrib(homeGk).saves = Math.max(0, awayOnTarget - awayGoals);
  ensureContrib(awayGk).saves = Math.max(0, homeOnTarget - homeGoals);

  if (awayGoals === 0) {
    ensureContrib(homeGk).rating = Math.min(9.4, Number((ensureContrib(homeGk).rating + 0.9).toFixed(1)));
  }
  if (homeGoals === 0) {
    ensureContrib(awayGk).rating = Math.min(9.4, Number((ensureContrib(awayGk).rating + 0.9).toFixed(1)));
  }

  events.sort((a, b) => a.minute - b.minute);

  const possHome = Math.max(
    34,
    Math.min(68, Math.round(51 + (home.midfieldRating - away.midfieldRating) * 1.4 + (Math.random() * 8 - 4)))
  );

  return {
    id: `res-${homeClubId}-${awayClubId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    homeClubId,
    awayClubId,
    homeGoals,
    awayGoals,
    matchday,
    events,
    homeStats: {
      possessionTicks: possHome,
      shots: homeShots,
      shotsOnTarget: homeOnTarget,
      passesAttempted: Math.round(320 + possHome * 4.5),
      passesCompleted: Math.round((320 + possHome * 4.5) * (0.78 + home.midfieldRating * 0.0014)),
      tacklesWon: 10 + Math.floor(Math.random() * 10),
      saves: Math.max(0, awayOnTarget - awayGoals),
      corners: 2 + Math.floor(Math.random() * 7),
      fouls: 6 + Math.floor(Math.random() * 9),
      yellowCards: Math.floor(Math.random() * 3),
      xG: Number((homeLambda * (0.82 + Math.random() * 0.36)).toFixed(2)),
    },
    awayStats: {
      possessionTicks: 100 - possHome,
      shots: awayShots,
      shotsOnTarget: awayOnTarget,
      passesAttempted: Math.round(320 + (100 - possHome) * 4.5),
      passesCompleted: Math.round((320 + (100 - possHome) * 4.5) * (0.78 + away.midfieldRating * 0.0014)),
      tacklesWon: 10 + Math.floor(Math.random() * 10),
      saves: Math.max(0, homeOnTarget - homeGoals),
      corners: 2 + Math.floor(Math.random() * 7),
      fouls: 6 + Math.floor(Math.random() * 9),
      yellowCards: Math.floor(Math.random() * 3),
      xG: Number((awayLambda * (0.82 + Math.random() * 0.36)).toFixed(2)),
    },
    playerContributions,
    playedAt: new Date().toISOString(),
    wasSimulated: true,
  };
}

export function applyResultToSeason(
  season: SeasonSave,
  result: MatchResult,
  fixtureId?: string
): SeasonSave {
  const nextFixtures = season.fixtures.map((f) => {
    const isMatch =
      (fixtureId && f.id === fixtureId) ||
      (!fixtureId &&
        !f.played &&
        f.matchday === season.currentMatchday &&
        f.homeClubId === result.homeClubId &&
        f.awayClubId === result.awayClubId);
    if (isMatch) {
      return {
        ...f,
        played: true,
        homeGoals: result.homeGoals,
        awayGoals: result.awayGoals,
      };
    }
    return f;
  });

  const nextStandings: Record<string, StandingRow> = { ...season.standings };
  const updateClub = (clubId: string, gf: number, ga: number) => {
    const prev = nextStandings[clubId] || {
      clubId,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      points: 0,
      form: [],
    };
    const res: 'W' | 'D' | 'L' = gf > ga ? 'W' : gf === ga ? 'D' : 'L';
    nextStandings[clubId] = {
      ...prev,
      played: prev.played + 1,
      won: prev.won + (res === 'W' ? 1 : 0),
      drawn: prev.drawn + (res === 'D' ? 1 : 0),
      lost: prev.lost + (res === 'L' ? 1 : 0),
      gf: prev.gf + gf,
      ga: prev.ga + ga,
      gd: prev.gd + (gf - ga),
      points: prev.points + (res === 'W' ? 3 : res === 'D' ? 1 : 0),
      form: [...prev.form.slice(-4), res],
    };
  };

  updateClub(result.homeClubId, result.homeGoals, result.awayGoals);
  updateClub(result.awayClubId, result.awayGoals, result.homeGoals);

  const nextDeltas: Record<string, LivePlayerDelta> = { ...season.playerDeltas };
  Object.values(result.playerContributions).forEach((c) => {
    const prev = nextDeltas[c.playerId] || {
      appearances: 0,
      goals: 0,
      assists: 0,
      shots: 0,
      saves: 0,
      cleanSheets: 0,
      yellowCards: 0,
      ratingSum: 0,
      ratingCount: 0,
    };
    const player = EPL_PLAYERS.find((p) => p.id === c.playerId);
    const conceded = c.clubId === result.homeClubId ? result.awayGoals : result.homeGoals;
    nextDeltas[c.playerId] = {
      appearances: prev.appearances + 1,
      goals: prev.goals + c.goals,
      assists: prev.assists + c.assists,
      shots: prev.shots + c.shots,
      saves: prev.saves + c.saves,
      cleanSheets:
        prev.cleanSheets + (player?.position === 'GK' && conceded === 0 ? 1 : 0),
      yellowCards: prev.yellowCards + c.yellowCards,
      ratingSum: prev.ratingSum + c.rating,
      ratingCount: prev.ratingCount + 1,
    };
  });

  // Check if current matchday is complete
  const mdFixtures = nextFixtures.filter((f) => f.matchday === season.currentMatchday);
  const allPlayed = mdFixtures.length > 0 && mdFixtures.every((f) => f.played);

  return {
    ...season,
    currentMatchday: allPlayed ? Math.min(39, season.currentMatchday + 1) : season.currentMatchday,
    fixtures: nextFixtures,
    standings: nextStandings,
    playerDeltas: nextDeltas,
    recentResults: [result, ...season.recentResults].slice(0, 30),
  };
}

export function simulateRestOfMatchday(
  season: SeasonSave,
  skipFixtureId?: string
): SeasonSave {
  let updated = season;
  const remaining = season.fixtures.filter(
    (f) => f.matchday === season.currentMatchday && !f.played && f.id !== skipFixtureId
  );
  for (const fx of remaining) {
    const res = simulateQuickFixture(fx.homeClubId, fx.awayClubId, fx.matchday);
    updated = applyResultToSeason(updated, res, fx.id);
  }
  return updated;
}

export function getMergedPlayerStats(player: Player, deltas?: Record<string, LivePlayerDelta>) {
  const d = deltas?.[player.id];
  if (!d) {
    return {
      appearances: player.stats.appearances,
      goals: player.stats.goals,
      assists: player.stats.assists,
      xG: player.stats.xG,
      xA: player.stats.xA,
      shots: player.stats.shots,
      saves: player.stats.saves,
      cleanSheets: player.stats.cleanSheets,
      yellowCards: player.stats.yellowCards,
      avgRating: player.stats.avgRating,
      liveGoals: 0,
      liveAssists: 0,
    };
  }
  const totalApps = player.stats.appearances + d.appearances;
  const combinedRating =
    totalApps > 0
      ? (player.stats.avgRating * player.stats.appearances + d.ratingSum) /
        (player.stats.appearances + d.ratingCount)
      : player.stats.avgRating;

  return {
    appearances: totalApps,
    goals: player.stats.goals + d.goals,
    assists: player.stats.assists + d.assists,
    xG: Number((player.stats.xG + d.shots * 0.14).toFixed(1)),
    xA: Number((player.stats.xA + d.assists * 0.72).toFixed(1)),
    shots: player.stats.shots + d.shots,
    saves: player.stats.saves + d.saves,
    cleanSheets: player.stats.cleanSheets + d.cleanSheets,
    yellowCards: player.stats.yellowCards + d.yellowCards,
    avgRating: Number(combinedRating.toFixed(2)),
    liveGoals: d.goals,
    liveAssists: d.assists,
  };
}
