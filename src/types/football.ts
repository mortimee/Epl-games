export type Position = 'GK' | 'DEF' | 'MID' | 'FWD';
export type DetailedPosition =
  | 'GK'
  | 'RB'
  | 'CB'
  | 'LB'
  | 'CDM'
  | 'CM'
  | 'CAM'
  | 'RW'
  | 'LW'
  | 'ST';

export type Mentality = 'Defensive' | 'Balanced' | 'Attacking' | 'Gegenpress';
export type Difficulty = 'Amateur' | 'Pro' | 'World Class';
export type MatchLength = 2 | 3 | 5;
export type FormationKey = '4-3-3' | '4-2-3-1' | '4-4-2' | '3-4-2-1';

export type CrestMotif =
  | 'shield'
  | 'hexagon'
  | 'diamond'
  | 'circle'
  | 'banner';

export interface Club {
  id: string;
  name: string;
  shortName: string;
  code: string;
  city: string;
  stadium: string;
  capacity: number;
  manager: string;
  formation: FormationKey;
  mentality: Mentality;
  founded: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  awayPrimary: string;
  awaySecondary: string;
  gkColor: string;
  crestMotif: CrestMotif;
  attackRating: number;
  midfieldRating: number;
  defenseRating: number;
  overallRating: number;
  leagueTitles: number;
}

export interface PlayerAttributes {
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physical: number;
  gk?: number;
}

export interface PlayerSeasonBaseline {
  appearances: number;
  goals: number;
  assists: number;
  xG: number;
  xA: number;
  shots: number;
  passAccuracy: number;
  tacklesPer90: number;
  interceptionsPer90: number;
  cleanSheets: number;
  saves: number;
  yellowCards: number;
  redCards: number;
  avgRating: number;
}

export interface Player {
  id: string;
  clubId: string;
  name: string;
  shortName: string;
  number: number;
  position: Position;
  detailedPos: DetailedPosition;
  nationality: string;
  age: number;
  heightCm: number;
  preferredFoot: 'Right' | 'Left' | 'Both';
  marketValueM: number; // EUR millions
  overall: number;
  starter: boolean;
  attributes: PlayerAttributes;
  stats: PlayerSeasonBaseline;
  form: ('W' | 'D' | 'L')[];
}

export interface MatchEvent {
  id: string;
  minute: number;
  type: 'goal' | 'yellow' | 'save' | 'post' | 'sub' | 'kickoff' | 'halftime' | 'fulltime';
  teamId: string;
  playerName: string;
  secondaryPlayerName?: string;
  note: string;
}

export interface MatchTeamStats {
  possessionTicks: number;
  shots: number;
  shotsOnTarget: number;
  passesAttempted: number;
  passesCompleted: number;
  tacklesWon: number;
  saves: number;
  corners: number;
  fouls: number;
  yellowCards: number;
  xG: number;
}

export interface MatchPlayerContribution {
  playerId: string;
  clubId: string;
  goals: number;
  assists: number;
  shots: number;
  saves: number;
  passesCompleted: number;
  tacklesWon: number;
  yellowCards: number;
  rating: number;
}

export interface MatchResult {
  id: string;
  homeClubId: string;
  awayClubId: string;
  homeGoals: number;
  awayGoals: number;
  matchday?: number;
  events: MatchEvent[];
  homeStats: MatchTeamStats;
  awayStats: MatchTeamStats;
  playerContributions: Record<string, MatchPlayerContribution>;
  playedAt: string;
  wasSimulated: boolean;
}

export interface Fixture {
  id: string;
  matchday: number;
  homeClubId: string;
  awayClubId: string;
  played: boolean;
  homeGoals?: number;
  awayGoals?: number;
}

export interface StandingRow {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  form: ('W' | 'D' | 'L')[];
}

export interface LivePlayerDelta {
  appearances: number;
  goals: number;
  assists: number;
  shots: number;
  saves: number;
  cleanSheets: number;
  yellowCards: number;
  ratingSum: number;
  ratingCount: number;
}

export interface SeasonSave {
  userClubId: string;
  currentMatchday: number; // 1..38 (39 means complete)
  fixtures: Fixture[];
  standings: Record<string, StandingRow>;
  playerDeltas: Record<string, LivePlayerDelta>;
  recentResults: MatchResult[];
  difficulty: Difficulty;
  matchLength: MatchLength;
}

export interface MatchConfig {
  homeClubId: string;
  awayClubId: string;
  difficulty: Difficulty;
  matchLength: MatchLength;
  mode: 'friendly' | 'season';
  fixtureId?: string;
  matchday?: number;
  startAsSim?: boolean;
  mentality: Mentality;
}

export type AppView = 'match' | 'season' | 'clubs' | 'players' | 'penalties';

export interface ActiveMatchState {
  status: 'idle' | 'playing';
  config: MatchConfig;
}

export const MEDIA_ASSETS = {
  stadiumHero: '/src/assets/images/stadium_hero_1797789236425.jpg',
  penaltySpotlight: '/src/assets/images/penalty_spotlight_1797789234802.jpg',
  trophyShowcase: '/src/assets/images/trophy_showcase_1797789237096.jpg',
  pitchOverhead: '/src/assets/images/pitch_overhead_1797789236582.jpg',
} as const;
