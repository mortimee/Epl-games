import {
  Club,
  Difficulty,
  FormationKey,
  MatchConfig,
  MatchEvent,
  MatchPlayerContribution,
  MatchResult,
  MatchTeamStats,
  Mentality,
  Player,
} from '../types/football';
import { soundEngine } from '../audio/soundEngine';

export const PITCH_W = 1050;
export const PITCH_H = 680;
export const PITCH_PAD_X = 52;
export const PITCH_PAD_Y = 38;
export const FIELD_LEFT = PITCH_PAD_X;
export const FIELD_RIGHT = PITCH_W - PITCH_PAD_X;
export const FIELD_TOP = PITCH_PAD_Y;
export const FIELD_BOTTOM = PITCH_H - PITCH_PAD_Y;
export const FIELD_W = FIELD_RIGHT - FIELD_LEFT;
export const FIELD_H = FIELD_BOTTOM - FIELD_TOP;
export const GOAL_HALF_H = 56;
export const GOAL_DEPTH = 26;
const CENTER_X = PITCH_W / 2;
const CENTER_Y = PITCH_H / 2;

export type MatchPhase =
  | 'kickoff'
  | 'first_half'
  | 'halftime'
  | 'second_half'
  | 'goal_celebration'
  | 'set_piece'
  | 'fulltime';

export interface SimPlayer {
  id: string;
  data: Player;
  team: 'home' | 'away';
  homeAnchorX: number; // 0..1 when attacking right
  homeAnchorY: number; // 0..1
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  stamina: number; // 0..100
  isGk: boolean;
  kickCooldown: number;
  tackleCooldown: number;
  stunTimer: number;
  diveTimer: number;
  diveDirY: number;
  yellowCards: number;
  slotIndex: number;
}

export interface Ball {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  ownerId: string | null;
  lastTouchTeam: 'home' | 'away' | null;
  lastTouchPlayerId: string | null;
  lastPasserId: string | null;
  lastPasserTeam: 'home' | 'away' | null;
  shotInFlightTeam: 'home' | 'away' | null;
  trail: { x: number; y: number }[];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  chargeShot: boolean;
  touchX: number;
  touchY: number;
}

export interface MatchHudSnapshot {
  phase: MatchPhase;
  minute: number;
  addedTime: number;
  homeScore: number;
  awayScore: number;
  homeStats: MatchTeamStats;
  awayStats: MatchTeamStats;
  events: MatchEvent[];
  controlledPlayerName: string;
  controlledPlayerNumber: number;
  controlledPlayerStamina: number;
  ballOwnerName: string | null;
  ballOwnerTeam: 'home' | 'away' | null;
  userMentality: Mentality;
  isSimMode: boolean;
  simSpeed: 1 | 2 | 4;
  paused: boolean;
  bannerText: string | null;
  bannerSub: string | null;
  bannerTeam: 'home' | 'away' | null;
  shotCharge: number;
  homeOnPitchIds: string[];
  awayOnPitchIds: string[];
  subsUsed: number;
  maxSubs: number;
}

const FORMATION_SLOTS: Record<FormationKey, [number, number][]> = {
  '4-3-3': [
    [0.04, 0.5], // GK
    [0.2, 0.16], [0.18, 0.38], [0.18, 0.62], [0.2, 0.84], // Back 4
    [0.37, 0.5], [0.43, 0.28], [0.43, 0.72], // Mid 3
    [0.72, 0.2], [0.72, 0.8], [0.78, 0.5], // Front 3
  ],
  '4-2-3-1': [
    [0.04, 0.5],
    [0.2, 0.16], [0.18, 0.38], [0.18, 0.62], [0.2, 0.84],
    [0.36, 0.36], [0.36, 0.64],
    [0.58, 0.5], [0.64, 0.2], [0.64, 0.8],
    [0.79, 0.5],
  ],
  '4-4-2': [
    [0.04, 0.5],
    [0.2, 0.16], [0.18, 0.38], [0.18, 0.62], [0.2, 0.84],
    [0.46, 0.17], [0.42, 0.39], [0.42, 0.61], [0.46, 0.83],
    [0.76, 0.38], [0.76, 0.62],
  ],
  '3-4-2-1': [
    [0.04, 0.5],
    [0.19, 0.28], [0.17, 0.5], [0.19, 0.72],
    [0.44, 0.13], [0.38, 0.39], [0.38, 0.61], [0.44, 0.87],
    [0.64, 0.32], [0.64, 0.68],
    [0.8, 0.5],
  ],
};

function emptyStats(): MatchTeamStats {
  return {
    possessionTicks: 0,
    shots: 0,
    shotsOnTarget: 0,
    passesAttempted: 0,
    passesCompleted: 0,
    tacklesWon: 0,
    saves: 0,
    corners: 0,
    fouls: 0,
    yellowCards: 0,
    xG: 0,
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

function hexContrastText(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) || 0;
  const g = parseInt(clean.substring(2, 4), 16) || 0;
  const b = parseInt(clean.substring(4, 6), 16) || 0;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6 ? '#0f172a' : '#ffffff';
}

function colorsTooClose(a: string, b: string): boolean {
  const pa = a.replace('#', '');
  const pb = b.replace('#', '');
  const dr = (parseInt(pa.slice(0, 2), 16) || 0) - (parseInt(pb.slice(0, 2), 16) || 0);
  const dg = (parseInt(pa.slice(2, 4), 16) || 0) - (parseInt(pb.slice(2, 4), 16) || 0);
  const db = (parseInt(pa.slice(4, 6), 16) || 0) - (parseInt(pb.slice(4, 6), 16) || 0);
  return Math.hypot(dr, dg, db) < 115;
}

export class FootballMatchEngine {
  private homeClub: Club;
  private awayClub: Club;
  private config: MatchConfig;
  private awayKitPrimary: string;
  private awayKitSecondary: string;

  public players: SimPlayer[] = [];
  public ball: Ball;
  private particles: Particle[] = [];

  private phase: MatchPhase = 'kickoff';
  private half: 1 | 2 = 1;
  private phaseTimer = 1.25;
  private matchSecondsElapsed = 0; // real seconds played in halves
  private totalRealMatchSeconds: number;
  private addedTime = 2;
  private homeScore = 0;
  private awayScore = 0;
  private homeStats: MatchTeamStats = emptyStats();
  private awayStats: MatchTeamStats = emptyStats();
  private events: MatchEvent[] = [];
  private contributions: Record<string, MatchPlayerContribution> = {};

  private controlledId: string | null = null;
  private userMentality: Mentality;
  private isSimMode: boolean;
  private simSpeed: 1 | 2 | 4 = 1;
  private paused = false;
  private subsUsed = 0;
  private readonly maxSubs = 5;

  private bannerText: string | null = null;
  private bannerSub: string | null = null;
  private bannerTeam: 'home' | 'away' | null = null;

  private shotCharge = 0;
  private wasChargingShot = false;
  private leftNetRipple = 0;
  private rightNetRipple = 0;
  private cameraShake = 0;
  private kickoffTeam: 'home' | 'away' = 'home';
  private setPieceRestartX = CENTER_X;
  private setPieceRestartY = CENTER_Y;
  private setPieceTeam: 'home' | 'away' = 'home';

  private aiDecisionTimer = 0;
  private input: InputState = {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    chargeShot: false,
    touchX: 0,
    touchY: 0,
  };

  private onHudUpdate: (snapshot: MatchHudSnapshot) => void;
  private onMatchComplete: (result: MatchResult) => void;
  private lastHudPush = 0;
  private resultEmitted = false;
  private debugOverlay = false;

  constructor(
    homeClub: Club,
    awayClub: Club,
    homeXI: Player[],
    awayXI: Player[],
    config: MatchConfig,
    onHudUpdate: (snapshot: MatchHudSnapshot) => void,
    onMatchComplete: (result: MatchResult) => void
  ) {
    this.homeClub = homeClub;
    this.awayClub = awayClub;
    this.config = config;
    this.totalRealMatchSeconds = config.matchLength * 60;
    this.userMentality = config.mentality || homeClub.mentality;
    this.isSimMode = Boolean(config.startAsSim);
    this.onHudUpdate = onHudUpdate;
    this.onMatchComplete = onMatchComplete;

    // Kit clash detection so away shirts are always clearly distinct
    const useAwayKit = colorsTooClose(homeClub.primaryColor, awayClub.primaryColor);
    this.awayKitPrimary = useAwayKit ? awayClub.awayPrimary : awayClub.primaryColor;
    this.awayKitSecondary = useAwayKit ? awayClub.awaySecondary : awayClub.secondaryColor;

    this.ball = {
      x: CENTER_X,
      y: CENTER_Y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      ownerId: null,
      lastTouchTeam: null,
      lastTouchPlayerId: null,
      lastPasserId: null,
      lastPasserTeam: null,
      shotInFlightTeam: null,
      trail: [],
    };

    this.buildSquad('home', homeXI, homeClub.formation);
    this.buildSquad('away', awayXI, awayClub.formation);
    this.resetForKickoff('home');
    this.setBanner('Kickoff', `${homeClub.shortName} vs ${awayClub.shortName}`, 'home');
    this.pushEvent({
      minute: 1,
      type: 'kickoff',
      teamId: homeClub.id,
      playerName: homeClub.shortName,
      note: `Match underway at ${homeClub.stadium}`,
    });
    soundEngine.playWhistle('short');
    this.pushHud(true);
  }

  private buildSquad(team: 'home' | 'away', xi: Player[], formation: FormationKey) {
    const slots = FORMATION_SLOTS[formation] || FORMATION_SLOTS['4-2-3-1'];
    // Put GK in slot 0, then sort defenders, mids, fwds cleanly into slots
    const gk = xi.find((p) => p.position === 'GK') || xi[0];
    const rest = xi.filter((p) => p.id !== gk.id);
    const ordered: Player[] = [
      gk,
      ...rest.filter((p) => p.position === 'DEF'),
      ...rest.filter((p) => p.position === 'MID'),
      ...rest.filter((p) => p.position === 'FWD'),
    ].slice(0, 11);

    ordered.forEach((p, idx) => {
      const [ax, ay] = slots[idx] || [0.5, 0.5];
      this.players.push({
        id: `${team}-${p.id}`,
        data: p,
        team,
        homeAnchorX: ax,
        homeAnchorY: ay,
        x: CENTER_X,
        y: CENTER_Y,
        vx: 0,
        vy: 0,
        facing: team === 'home' ? 0 : Math.PI,
        stamina: 100,
        isGk: idx === 0,
        kickCooldown: 0,
        tackleCooldown: 0,
        stunTimer: 0,
        diveTimer: 0,
        diveDirY: 0,
        yellowCards: 0,
        slotIndex: idx,
      });

      this.contributions[p.id] = {
        playerId: p.id,
        clubId: p.clubId,
        goals: 0,
        assists: 0,
        shots: 0,
        saves: 0,
        passesCompleted: 0,
        tacklesWon: 0,
        yellowCards: 0,
        rating: 6.4,
      };
    });
  }

  private attackingRight(team: 'home' | 'away'): boolean {
    if (this.half === 1) return team === 'home';
    return team === 'away';
  }

  private goalXFor(team: 'home' | 'away'): number {
    return this.attackingRight(team) ? FIELD_RIGHT : FIELD_LEFT;
  }

  private ownGoalXFor(team: 'home' | 'away'): number {
    return this.attackingRight(team) ? FIELD_LEFT : FIELD_RIGHT;
  }

  private anchorToWorld(team: 'home' | 'away', ax: number, ay: number): { x: number; y: number } {
    const right = this.attackingRight(team);
    const wx = right ? FIELD_LEFT + ax * FIELD_W : FIELD_RIGHT - ax * FIELD_W;
    const wy = right ? FIELD_TOP + ay * FIELD_H : FIELD_BOTTOM - ay * FIELD_H;
    return { x: wx, y: wy };
  }

  private resetForKickoff(teamWithBall: 'home' | 'away') {
    this.kickoffTeam = teamWithBall;
    this.ball.x = CENTER_X;
    this.ball.y = CENTER_Y;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.ownerId = null;
    this.ball.shotInFlightTeam = null;
    this.ball.lastPasserId = null;
    this.ball.lastPasserTeam = null;
    this.ball.trail = [];

    for (const p of this.players) {
      const clampedAx = Math.min(0.47, p.homeAnchorX * 0.88);
      const pos = this.anchorToWorld(p.team, clampedAx, p.homeAnchorY);
      p.x = pos.x;
      p.y = pos.y;
      p.vx = 0;
      p.vy = 0;
      p.facing = this.attackingRight(p.team) ? 0 : Math.PI;
      p.kickCooldown = 0;
      p.tackleCooldown = 0;
      p.stunTimer = 0;
      p.diveTimer = 0;
    }

    // Place striker right on center spot for the kickoff team
    const kickTeamPlayers = this.players.filter((p) => p.team === teamWithBall && !p.isGk);
    const striker = kickTeamPlayers.sort((a, b) => b.homeAnchorX - a.homeAnchorX)[0];
    if (striker) {
      const dir = this.attackingRight(teamWithBall) ? -1 : 1;
      striker.x = CENTER_X + dir * 10;
      striker.y = CENTER_Y;
      this.ball.ownerId = striker.id;
      this.ball.lastTouchTeam = teamWithBall;
      this.ball.lastTouchPlayerId = striker.data.id;
      if (teamWithBall === 'home') {
        this.controlledId = striker.id;
      }
    }

    if (teamWithBall !== 'home' || !this.controlledId) {
      const homeOutfield = this.players.filter((p) => p.team === 'home' && !p.isGk);
      const closest = homeOutfield.sort(
        (a, b) => dist(a.x, a.y, CENTER_X, CENTER_Y) - dist(b.x, b.y, CENTER_X, CENTER_Y)
      )[0];
      if (closest) this.controlledId = closest.id;
    }
  }

  private setBanner(text: string | null, sub: string | null, team: 'home' | 'away' | null) {
    this.bannerText = text;
    this.bannerSub = sub;
    this.bannerTeam = team;
  }

  private pushEvent(e: Omit<MatchEvent, 'id'>) {
    this.events.unshift({
      ...e,
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    });
    if (this.events.length > 40) this.events.pop();
  }

  public getMinute(): number {
    const halfDur = this.totalRealMatchSeconds / 2;
    if (this.phase === 'fulltime') return 90;
    if (this.phase === 'halftime') return 45;
    const raw = (this.matchSecondsElapsed / halfDur) * 45;
    return clamp(Math.floor(raw) + 1, 1, 90 + this.addedTime);
  }

  // Public controls
  public setInput(partial: Partial<InputState>) {
    this.input = { ...this.input, ...partial };
  }

  public setMentality(m: Mentality) {
    this.userMentality = m;
    this.pushHud(true);
  }

  public setSimMode(sim: boolean) {
    this.isSimMode = sim;
    this.shotCharge = 0;
    this.wasChargingShot = false;
    this.pushHud(true);
  }

  public setSimSpeed(speed: 1 | 2 | 4) {
    this.simSpeed = speed;
    this.pushHud(true);
  }

  public togglePause(): boolean {
    if (this.phase === 'fulltime') return false;
    this.paused = !this.paused;
    this.pushHud(true);
    return this.paused;
  }

  public startSecondHalf() {
    if (this.phase !== 'halftime') return;
    this.half = 2;
    this.matchSecondsElapsed = this.totalRealMatchSeconds / 2;
    this.phase = 'kickoff';
    this.phaseTimer = 1.1;
    this.resetForKickoff('away');
    this.setBanner('Second Half', 'Teams switch ends', 'away');
    this.pushEvent({
      minute: 46,
      type: 'kickoff',
      teamId: this.awayClub.id,
      playerName: this.awayClub.shortName,
      note: 'Second half underway',
    });
    soundEngine.playWhistle('short');
    this.pushHud(true);
  }

  public substitutePlayer(outPlayerId: string, inPlayer: Player): boolean {
    if (this.subsUsed >= this.maxSubs) return false;
    const target = this.players.find((p) => p.team === 'home' && p.data.id === outPlayerId);
    if (!target || target.isGk) return false;
    if (this.players.some((p) => p.team === 'home' && p.data.id === inPlayer.id)) return false;

    const oldName = target.data.shortName;
    target.data = inPlayer;
    target.id = `home-${inPlayer.id}`;
    target.stamina = 100;
    if (this.controlledId === `home-${outPlayerId}`) {
      this.controlledId = target.id;
    }
    this.contributions[inPlayer.id] = {
      playerId: inPlayer.id,
      clubId: inPlayer.clubId,
      goals: 0,
      assists: 0,
      shots: 0,
      saves: 0,
      passesCompleted: 0,
      tacklesWon: 0,
      yellowCards: 0,
      rating: 6.5,
    };
    this.subsUsed += 1;
    this.pushEvent({
      minute: this.getMinute(),
      type: 'sub',
      teamId: this.homeClub.id,
      playerName: inPlayer.shortName,
      secondaryPlayerName: oldName,
      note: `${inPlayer.shortName} replaces ${oldName}`,
    });
    soundEngine.playUiTick();
    this.pushHud(true);
    return true;
  }

  public actionPass() {
    if (this.isSimMode || this.paused) return;
    if (this.phase !== 'first_half' && this.phase !== 'second_half') return;
    const owner = this.getBallOwner();
    if (owner && owner.team === 'home') {
      const aim = this.getAimVector(owner);
      this.performPass(owner, aim.x, aim.y, false);
    } else {
      this.switchToBestDefender();
    }
  }

  public actionThroughBall() {
    if (this.isSimMode || this.paused) return;
    if (this.phase !== 'first_half' && this.phase !== 'second_half') return;
    const owner = this.getBallOwner();
    if (owner && owner.team === 'home') {
      const aim = this.getAimVector(owner);
      this.performPass(owner, aim.x, aim.y, true);
    } else {
      // Pressing tackle
      const ctrl = this.getControlledPlayer();
      if (ctrl) this.performTackle(ctrl);
    }
  }

  public actionShootOrTackle(powerOverride?: number) {
    if (this.isSimMode || this.paused) return;
    if (this.phase !== 'first_half' && this.phase !== 'second_half') return;
    const owner = this.getBallOwner();
    if (owner && owner.team === 'home') {
      const aim = this.getAimVector(owner);
      this.performShot(owner, powerOverride ?? clamp(this.shotCharge, 0.35, 1), aim.y);
      this.shotCharge = 0;
    } else {
      const ctrl = this.getControlledPlayer();
      if (ctrl) this.performTackle(ctrl);
    }
  }

  public handlePitchClick(worldX: number, worldY: number) {
    if (this.isSimMode || this.paused) return;
    if (this.phase !== 'first_half' && this.phase !== 'second_half') return;
    const owner = this.getBallOwner();
    if (owner && owner.team === 'home') {
      const goalX = this.goalXFor('home');
      // If clicking near opponent goal, shoot toward that corner!
      if (Math.abs(worldX - goalX) < 130 && Math.abs(worldY - CENTER_Y) < 120) {
        const aimY = clamp((worldY - CENTER_Y) / GOAL_HALF_H, -0.92, 0.92);
        const power = clamp(dist(owner.x, owner.y, goalX, worldY) / 380, 0.55, 0.95);
        this.performShot(owner, power, aimY);
      } else {
        const dx = worldX - owner.x;
        const dy = worldY - owner.y;
        const len = Math.hypot(dx, dy) || 1;
        this.performPass(owner, dx / len, dy / len, dist(owner.x, owner.y, worldX, worldY) > 210);
      }
    } else {
      // Switch to player closest to click
      const candidates = this.players.filter((p) => p.team === 'home' && !p.isGk);
      const best = candidates.sort(
        (a, b) => dist(a.x, a.y, worldX, worldY) - dist(b.x, b.y, worldX, worldY)
      )[0];
      if (best) this.controlledId = best.id;
    }
  }

  private getControlledPlayer(): SimPlayer | undefined {
    let p = this.players.find((pl) => pl.id === this.controlledId && pl.team === 'home');
    if (!p) {
      this.switchToBestDefender();
      p = this.players.find((pl) => pl.id === this.controlledId && pl.team === 'home');
    }
    return p;
  }

  private getBallOwner(): SimPlayer | undefined {
    if (!this.ball.ownerId) return undefined;
    return this.players.find((p) => p.id === this.ball.ownerId);
  }

  private getAimVector(p: SimPlayer): { x: number; y: number } {
    let mx = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0) + this.input.touchX;
    let my = (this.input.down ? 1 : 0) - (this.input.up ? 1 : 0) + this.input.touchY;
    const mag = Math.hypot(mx, my);
    if (mag > 0.15) {
      return { x: mx / mag, y: my / mag };
    }
    return { x: Math.cos(p.facing), y: Math.sin(p.facing) };
  }

  private switchToBestDefender() {
    const candidates = this.players.filter((p) => p.team === 'home' && !p.isGk);
    if (candidates.length === 0) return;
    candidates.sort(
      (a, b) =>
        dist(a.x, a.y, this.ball.x, this.ball.y) - dist(b.x, b.y, this.ball.x, this.ball.y)
    );
    this.controlledId = candidates[0].id;
  }

  private performPass(passer: SimPlayer, dirX: number, dirY: number, isThrough: boolean) {
    const teammates = this.players.filter((p) => p.team === passer.team && p.id !== passer.id && !p.isGk);
    let bestTarget: SimPlayer | null = null;
    let bestScore = -999;

    const passSkill = passer.data.attributes.passing / 100;

    for (const mate of teammates) {
      const dx = mate.x - passer.x;
      const dy = mate.y - passer.y;
      const d = Math.hypot(dx, dy);
      if (d < 24 || d > 540) continue;
      const align = (dx * dirX + dy * dirY) / d;
      if (align < 0.25 && !isThrough) continue;
      const forwardBonus = this.attackingRight(passer.team) ? dx * 0.0014 : -dx * 0.0014;
      const distPenalty = Math.abs(d - (isThrough ? 210 : 140)) * 0.002;
      const score = align * 2.2 + forwardBonus - distPenalty;
      if (score > bestScore) {
        bestScore = score;
        bestTarget = mate;
      }
    }

    let tx = passer.x + dirX * 150;
    let ty = passer.y + dirY * 150;
    if (bestTarget) {
      const lead = isThrough ? (this.attackingRight(passer.team) ? 58 : -58) : 0;
      tx = bestTarget.x + bestTarget.vx * (isThrough ? 0.45 : 0.18) + lead;
      ty = bestTarget.y + bestTarget.vy * (isThrough ? 0.45 : 0.18);
    }

    const dx = tx - this.ball.x;
    const dy = ty - this.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = clamp(290 + d * 1.15 + passSkill * 110, 310, 620);

    // Slight inaccuracy scaled by passing attribute
    const spread = (1 - passSkill) * 0.14;
    const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * spread;

    this.ball.ownerId = null;
    this.ball.vx = Math.cos(angle) * speed;
    this.ball.vy = Math.sin(angle) * speed;
    this.ball.vz = isThrough ? 70 : 18;
    this.ball.lastTouchTeam = passer.team;
    this.ball.lastTouchPlayerId = passer.data.id;
    this.ball.lastPasserId = passer.data.id;
    this.ball.lastPasserTeam = passer.team;
    this.ball.shotInFlightTeam = null;
    passer.kickCooldown = 0.28;
    passer.facing = angle;

    const stats = passer.team === 'home' ? this.homeStats : this.awayStats;
    stats.passesAttempted += 1;

    if (passer.team === 'home' && bestTarget) {
      this.controlledId = bestTarget.id;
    }

    soundEngine.playPass();
  }

  private performShot(shooter: SimPlayer, power: number, aimOffsetNorm?: number) {
    const goalX = this.goalXFor(shooter.team);
    const shotSkill = shooter.data.attributes.shooting / 100;
    const dGoal = dist(shooter.x, shooter.y, goalX, CENTER_Y);

    // Calculate xG contribution for realistic match analytics
    const xg = clamp(
      0.42 * Math.exp(-dGoal / 215) * (0.75 + shotSkill * 0.5),
      0.02,
      0.62
    );

    const targetY =
      aimOffsetNorm !== undefined
        ? CENTER_Y + clamp(aimOffsetNorm, -0.95, 0.95) * (GOAL_HALF_H - 6)
        : CENTER_Y + (Math.random() * 2 - 1) * (GOAL_HALF_H - 10);

    const baseAngle = Math.atan2(targetY - this.ball.y, goalX - this.ball.x);
    // Sweet-spot power is 0.6..0.86; over-charging slightly widens error
    const overchargePenalty = power > 0.9 ? (power - 0.9) * 0.7 : 0;
    const inaccuracy = (1.05 - shotSkill) * 0.22 + overchargePenalty;
    const finalAngle = baseAngle + (Math.random() - 0.5) * inaccuracy;
    const shotSpeed = 480 + power * 360 + shotSkill * 110;

    this.ball.ownerId = null;
    this.ball.vx = Math.cos(finalAngle) * shotSpeed;
    this.ball.vy = Math.sin(finalAngle) * shotSpeed;
    this.ball.vz = 55 + power * 105;
    this.ball.lastTouchTeam = shooter.team;
    this.ball.lastTouchPlayerId = shooter.data.id;
    this.ball.shotInFlightTeam = shooter.team;
    shooter.kickCooldown = 0.45;
    shooter.facing = finalAngle;

    const stats = shooter.team === 'home' ? this.homeStats : this.awayStats;
    stats.shots += 1;
    stats.xG = Number((stats.xG + xg).toFixed(2));
    const contrib = this.contributions[shooter.data.id];
    if (contrib) contrib.shots += 1;

    // Predict if on target
    const timeToGoal = Math.abs(goalX - this.ball.x) / Math.max(100, Math.abs(this.ball.vx));
    const predictedY = this.ball.y + this.ball.vy * timeToGoal;
    if (Math.abs(predictedY - CENTER_Y) <= GOAL_HALF_H + 4) {
      stats.shotsOnTarget += 1;
    }

    soundEngine.playKick(clamp(power, 0.45, 1));
  }

  private performTackle(tackler: SimPlayer) {
    if (tackler.tackleCooldown > 0 || tackler.stunTimer > 0) return;
    const dirX = Math.cos(tackler.facing);
    const dirY = Math.sin(tackler.facing);
    tackler.vx = dirX * 330;
    tackler.vy = dirY * 330;
    tackler.tackleCooldown = 0.85;
    tackler.stamina = Math.max(10, tackler.stamina - 4);
    soundEngine.playTackle();

    const owner = this.getBallOwner();
    if (owner && owner.team !== tackler.team && dist(tackler.x, tackler.y, this.ball.x, this.ball.y) < 36) {
      const defPower = tackler.data.attributes.defending * 0.65 + tackler.data.attributes.physical * 0.35;
      const driPower = owner.data.attributes.dribbling * 0.65 + owner.data.attributes.physical * 0.35;
      const winChance = clamp(0.52 + (defPower - driPower) * 0.012, 0.25, 0.88);
      if (Math.random() < winChance) {
        this.ball.ownerId = tackler.id;
        this.ball.lastTouchTeam = tackler.team;
        this.ball.lastTouchPlayerId = tackler.data.id;
        this.ball.lastPasserId = null;
        this.ball.shotInFlightTeam = null;
        owner.stunTimer = 0.55;
        owner.kickCooldown = 0.5;
        const stats = tackler.team === 'home' ? this.homeStats : this.awayStats;
        stats.tacklesWon += 1;
        const contrib = this.contributions[tackler.data.id];
        if (contrib) {
          contrib.tacklesWon += 1;
          contrib.rating = Math.min(9.8, Number((contrib.rating + 0.14).toFixed(2)));
        }
        if (tackler.team === 'home') this.controlledId = tackler.id;
      } else if (Math.random() < 0.22) {
        // Occasional realistic yellow card foul
        const stats = tackler.team === 'home' ? this.homeStats : this.awayStats;
        stats.fouls += 1;
        if (tackler.yellowCards === 0 && Math.random() < 0.32) {
          tackler.yellowCards = 1;
          stats.yellowCards += 1;
          const club = tackler.team === 'home' ? this.homeClub : this.awayClub;
          const contrib = this.contributions[tackler.data.id];
          if (contrib) {
            contrib.yellowCards += 1;
            contrib.rating = Math.max(5.0, Number((contrib.rating - 0.35).toFixed(2)));
          }
          this.pushEvent({
            minute: this.getMinute(),
            type: 'yellow',
            teamId: club.id,
            playerName: tackler.data.shortName,
            note: 'Late challenge · Yellow card',
          });
        }
      }
    }
  }

  public update(rawDt: number) {
    if (this.paused) return;
    const clampedDt = Math.min(rawDt, 0.04);
    const steps = this.isSimMode ? this.simSpeed : 1;

    for (let s = 0; s < steps; s++) {
      this.stepSimulation(clampedDt);
    }

    const now = performance.now();
    if (now - this.lastHudPush > 95) {
      this.pushHud(false);
    }
  }

  private stepSimulation(dt: number) {
    // Decay visual effects
    this.leftNetRipple = Math.max(0, this.leftNetRipple - dt * 1.8);
    this.rightNetRipple = Math.max(0, this.rightNetRipple - dt * 1.8);
    this.cameraShake = Math.max(0, this.cameraShake - dt * 22);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 90 * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    if (this.phase === 'fulltime' || this.phase === 'halftime') return;

    if (this.phase === 'kickoff') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = this.half === 1 ? 'first_half' : 'second_half';
        this.setBanner(null, null, null);
        this.pushHud(true);
      }
      return;
    }

    if (this.phase === 'goal_celebration') {
      this.phaseTimer -= dt;
      this.updateBallPhysics(dt, true);
      if (this.phaseTimer <= 0) {
        const concedingTeam: 'home' | 'away' = this.bannerTeam === 'home' ? 'away' : 'home';
        this.phase = 'kickoff';
        this.phaseTimer = 1.05;
        this.resetForKickoff(concedingTeam);
        this.setBanner('Kickoff', null, concedingTeam);
        soundEngine.playWhistle('short');
        this.pushHud(true);
      }
      return;
    }

    if (this.phase === 'set_piece') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.ball.x = this.setPieceRestartX;
        this.ball.y = this.setPieceRestartY;
        this.ball.z = 0;
        this.ball.vx = 0;
        this.ball.vy = 0;
        this.ball.vz = 0;
        this.ball.shotInFlightTeam = null;
        this.ball.trail = [];
        const candidates = this.players.filter((p) => p.team === this.setPieceTeam);
        const taker = candidates.sort(
          (a, b) => dist(a.x, a.y, this.setPieceRestartX, this.setPieceRestartY) - dist(b.x, b.y, this.setPieceRestartX, this.setPieceRestartY)
        )[0];
        if (taker) {
          taker.x = this.setPieceRestartX;
          taker.y = this.setPieceRestartY;
          this.ball.ownerId = taker.id;
          this.ball.lastTouchTeam = taker.team;
          this.ball.lastTouchPlayerId = taker.data.id;
          if (taker.team === 'home') this.controlledId = taker.id;
        }
        this.phase = this.half === 1 ? 'first_half' : 'second_half';
        this.setBanner(null, null, null);
      }
      return;
    }

    // Active play clock
    this.matchSecondsElapsed += dt;
    const halfDur = this.totalRealMatchSeconds / 2;
    if (this.half === 1 && this.matchSecondsElapsed >= halfDur) {
      this.phase = 'halftime';
      this.setBanner('Halftime', `${this.homeClub.shortName} ${this.homeScore} — ${this.awayScore} ${this.awayClub.shortName}`, null);
      this.pushEvent({
        minute: 45,
        type: 'halftime',
        teamId: this.homeClub.id,
        playerName: 'Referee',
        note: `Halftime score ${this.homeScore}-${this.awayScore}`,
      });
      soundEngine.playWhistle('double');
      this.pushHud(true);
      return;
    }
    if (this.half === 2 && this.matchSecondsElapsed >= this.totalRealMatchSeconds) {
      this.finishMatch();
      return;
    }

    // Track possession
    if (this.ball.lastTouchTeam === 'home') this.homeStats.possessionTicks += 1;
    else if (this.ball.lastTouchTeam === 'away') this.awayStats.possessionTicks += 1;

    // Handle shot charging from held keyboard/button input
    if (!this.isSimMode) {
      const owner = this.getBallOwner();
      if (this.input.chargeShot && owner && owner.team === 'home') {
        this.wasChargingShot = true;
        this.shotCharge = Math.min(1, this.shotCharge + dt * 1.45);
      } else if (this.wasChargingShot) {
        this.wasChargingShot = false;
        if (owner && owner.team === 'home') {
          this.actionShootOrTackle(Math.max(0.32, this.shotCharge));
        }
        this.shotCharge = 0;
      } else if (this.input.chargeShot && (!owner || owner.team !== 'home')) {
        const ctrl = this.getControlledPlayer();
        if (ctrl && ctrl.tackleCooldown <= 0) this.performTackle(ctrl);
      }
    }

    this.aiDecisionTimer -= dt;
    this.updatePlayers(dt);
    this.updateBallPhysics(dt, false);
    this.checkPossessionAndSaves();
  }

  private updatePlayers(dt: number) {
    const owner = this.getBallOwner();
    const diffSpeedFactor =
      this.config.difficulty === 'Amateur' ? 0.84 : this.config.difficulty === 'World Class' ? 1.07 : 0.96;

    // Find nearest chasing defender for each team
    const homeOutfield = this.players.filter((p) => p.team === 'home' && !p.isGk);
    const awayOutfield = this.players.filter((p) => p.team === 'away' && !p.isGk);
    const nearestHome = [...homeOutfield].sort(
      (a, b) => dist(a.x, a.y, this.ball.x, this.ball.y) - dist(b.x, b.y, this.ball.x, this.ball.y)
    )[0];
    const nearestAway = [...awayOutfield].sort(
      (a, b) => dist(a.x, a.y, this.ball.x, this.ball.y) - dist(b.x, b.y, this.ball.x, this.ball.y)
    )[0];

    // Auto-switch controlled defender smoothly if ball is far away and user isn't carrying
    if (!this.isSimMode && (!owner || owner.team !== 'home') && nearestHome) {
      const ctrl = this.getControlledPlayer();
      if (ctrl && dist(ctrl.x, ctrl.y, this.ball.x, this.ball.y) > dist(nearestHome.x, nearestHome.y, this.ball.x, this.ball.y) + 95) {
        this.controlledId = nearestHome.id;
      }
    }

    for (const p of this.players) {
      p.kickCooldown = Math.max(0, p.kickCooldown - dt);
      p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);
      p.stunTimer = Math.max(0, p.stunTimer - dt);
      p.diveTimer = Math.max(0, p.diveTimer - dt);

      if (p.stunTimer > 0) {
        p.vx *= 0.86;
        p.vy *= 0.86;
        p.x = clamp(p.x + p.vx * dt, FIELD_LEFT + 8, FIELD_RIGHT - 8);
        p.y = clamp(p.y + p.vy * dt, FIELD_TOP + 8, FIELD_BOTTOM - 8);
        continue;
      }

      const isUserControl =
        !this.isSimMode &&
        p.team === 'home' &&
        (owner?.team === 'home' ? p.id === owner.id : p.id === this.controlledId);

      const hasBall = owner?.id === p.id;
      const paceNorm = p.data.attributes.pace / 100;
      const driNorm = p.data.attributes.dribbling / 100;
      const staminaFactor = 0.72 + (p.stamina / 100) * 0.28;
      let maxSpeed = (118 + paceNorm * 66) * staminaFactor;
      if (hasBall) maxSpeed *= 0.84 + driNorm * 0.1;
      if (p.team === 'away') maxSpeed *= diffSpeedFactor;

      if (p.isGk) {
        this.updateGoalkeeper(p, dt);
        continue;
      }

      if (isUserControl) {
        let mx = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0) + this.input.touchX;
        let my = (this.input.down ? 1 : 0) - (this.input.up ? 1 : 0) + this.input.touchY;
        const mag = Math.hypot(mx, my);
        if (mag > 0.05) {
          mx /= Math.max(1, mag);
          my /= Math.max(1, mag);
          const sprinting = this.input.sprint && p.stamina > 8;
          if (sprinting) {
            maxSpeed *= 1.24;
            const drainRate = 12 - (p.data.attributes.physical / 100) * 4.5;
            p.stamina = Math.max(5, p.stamina - drainRate * dt);
          } else {
            p.stamina = Math.min(100, p.stamina + 3.2 * dt);
          }
          p.vx += (mx * maxSpeed - p.vx) * Math.min(1, dt * 11);
          p.vy += (my * maxSpeed - p.vy) * Math.min(1, dt * 11);
          p.facing = Math.atan2(my, mx);
        } else {
          p.vx *= 0.82;
          p.vy *= 0.82;
          p.stamina = Math.min(100, p.stamina + 5.5 * dt);
        }
      } else {
        this.updateAiPlayer(
          p,
          dt,
          maxSpeed,
          owner,
          p.team === 'home' ? nearestHome : nearestAway
        );
      }

      // Soft separation between nearby players so squads stay readable
      for (const other of this.players) {
        if (other.id === p.id) continue;
        const d = dist(p.x, p.y, other.x, other.y);
        if (d > 0.1 && d < 24) {
          const push = (24 - d) * 2.1;
          p.vx += ((p.x - other.x) / d) * push;
          p.vy += ((p.y - other.y) / d) * push;
        }
      }

      p.x = clamp(p.x + p.vx * dt, FIELD_LEFT + 10, FIELD_RIGHT - 10);
      p.y = clamp(p.y + p.vy * dt, FIELD_TOP + 10, FIELD_BOTTOM - 10);

      // Keep ball tethered to owner's feet smoothly
      if (owner?.id === p.id) {
        const reach = 13 + (hasBall ? 2 : 0);
        this.ball.x = p.x + Math.cos(p.facing) * reach;
        this.ball.y = p.y + Math.sin(p.facing) * reach;
        this.ball.z = 0;
        this.ball.vx = p.vx;
        this.ball.vy = p.vy;
      }
    }
  }

  private updateGoalkeeper(gk: SimPlayer, dt: number) {
    const ownGoalX = this.ownGoalXFor(gk.team);
    const dir = this.attackingRight(gk.team) ? 1 : -1;
    const targetX = ownGoalX + dir * 24;
    const targetY = clamp(this.ball.y, CENTER_Y - GOAL_HALF_H + 6, CENTER_Y + GOAL_HALF_H - 6);
    const gkSkill = (gk.data.attributes.gk || 78) / 100;
    const speed = 115 + gkSkill * 85;

    if (gk.diveTimer > 0) {
      gk.y = clamp(gk.y + gk.diveDirY * 260 * dt, CENTER_Y - GOAL_HALF_H - 6, CENTER_Y + GOAL_HALF_H + 6);
      return;
    }

    const dx = targetX - gk.x;
    const dy = targetY - gk.y;
    const d = Math.hypot(dx, dy);
    if (d > 2) {
      gk.vx = (dx / d) * Math.min(speed, d * 6);
      gk.vy = (dy / d) * Math.min(speed, d * 6);
      gk.x += gk.vx * dt;
      gk.y += gk.vy * dt;
    } else {
      gk.vx = 0;
      gk.vy = 0;
    }
    gk.facing = Math.atan2(this.ball.y - gk.y, this.ball.x - gk.x);

    // If GK holds the ball, quickly distribute to open defender/midfielder
    if (this.ball.ownerId === gk.id) {
      this.ball.x = gk.x + Math.cos(gk.facing) * 12;
      this.ball.y = gk.y + Math.sin(gk.facing) * 12;
      if (gk.kickCooldown <= 0) {
        const mates = this.players.filter((p) => p.team === gk.team && !p.isGk);
        const safeMate = mates.sort(
          (a, b) => dist(a.x, a.y, gk.x, gk.y) - dist(b.x, b.y, gk.x, gk.y)
        )[2] || mates[0];
        if (safeMate) {
          const ang = Math.atan2(safeMate.y - gk.y, safeMate.x - gk.x);
          this.performPass(gk, Math.cos(ang), Math.sin(ang), false);
          gk.kickCooldown = 0.7;
        }
      }
    }
  }

  private updateAiPlayer(
    p: SimPlayer,
    dt: number,
    maxSpeed: number,
    owner: SimPlayer | undefined,
    nearestChaser: SimPlayer | undefined
  ) {
    const teamHasBall = owner?.team === p.team;
    const oppHasBall = owner && owner.team !== p.team;
    const mentality = p.team === 'home' ? this.userMentality : this.awayClub.mentality;
    const mentalityShift =
      mentality === 'Defensive' ? -0.1 : mentality === 'Attacking' ? 0.09 : mentality === 'Gegenpress' ? 0.13 : 0;

    // 1. If this AI player has the ball, make smart football decisions!
    if (owner?.id === p.id) {
      const goalX = this.goalXFor(p.team);
      const dGoal = dist(p.x, p.y, goalX, CENTER_Y);
      const dirX = Math.cos(Math.atan2(CENTER_Y - p.y, goalX - p.x));
      const dirY = Math.sin(Math.atan2(CENTER_Y - p.y, goalX - p.x));

      const oppNearest = this.players
        .filter((o) => o.team !== p.team && !o.isGk)
        .sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0];
      const pressure = oppNearest ? dist(oppNearest.x, oppNearest.y, p.x, p.y) : 999;

      if (p.kickCooldown <= 0 && this.aiDecisionTimer <= 0) {
        this.aiDecisionTimer = 0.16;
        // Shoot in good range
        if (dGoal < 235 && (dGoal < 165 || Math.random() < 0.32)) {
          const power = clamp(0.56 + (dGoal / 320) * 0.3 + Math.random() * 0.12, 0.55, 0.9);
          this.performShot(p, power);
          return;
        }
        // Pass under pressure or to advance ball
        if (pressure < 68 || (Math.random() < 0.24 && p.data.position !== 'FWD')) {
          this.performPass(p, dirX, dirY, Math.random() < 0.28);
          return;
        }
      }

      // Dribble toward goal, slightly curving around nearest defender
      let steerY = dirY;
      if (oppNearest && pressure < 85) {
        steerY += p.y > oppNearest.y ? 0.55 : -0.55;
      }
      const len = Math.hypot(dirX, steerY) || 1;
      p.vx += ((dirX / len) * maxSpeed - p.vx) * Math.min(1, dt * 8);
      p.vy += ((steerY / len) * maxSpeed - p.vy) * Math.min(1, dt * 8);
      p.facing = Math.atan2(p.vy, p.vx);
      p.stamina = Math.min(100, p.stamina + 2 * dt);
      return;
    }

    // 2. If this AI player is the closest defender / chaser, press the ball!
    const isChaser = nearestChaser?.id === p.id;
    const pressRadius = mentality === 'Gegenpress' ? 320 : 210;
    if (
      isChaser &&
      (!teamHasBall) &&
      (dist(p.x, p.y, this.ball.x, this.ball.y) < pressRadius || !owner)
    ) {
      const dx = this.ball.x - p.x;
      const dy = this.ball.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      p.vx += ((dx / d) * maxSpeed - p.vx) * Math.min(1, dt * 9);
      p.vy += ((dy / d) * maxSpeed - p.vy) * Math.min(1, dt * 9);
      p.facing = Math.atan2(dy, dx);
      if (oppHasBall && d < 32 && p.tackleCooldown <= 0 && Math.random() < 0.08) {
        this.performTackle(p);
      }
      p.stamina = Math.max(18, p.stamina - (mentality === 'Gegenpress' ? 2.4 : 1.0) * dt);
      return;
    }

    // 3. Tactical formation movement shifted by ball position & mentality
    const ballProgress = this.attackingRight(p.team)
      ? (this.ball.x - FIELD_LEFT) / FIELD_W
      : (FIELD_RIGHT - this.ball.x) / FIELD_W;

    const shiftX = (ballProgress - 0.5) * 0.28 + mentalityShift + (teamHasBall ? 0.08 : -0.07);
    const targetAx = clamp(p.homeAnchorX + shiftX, 0.12, 0.91);
    const ballYNorm = (this.ball.y - FIELD_TOP) / FIELD_H;
    const targetAy = clamp(
      p.homeAnchorY + (ballYNorm - 0.5) * (teamHasBall ? 0.18 : 0.34),
      0.08,
      0.92
    );
    const target = this.anchorToWorld(p.team, targetAx, targetAy);
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const d = Math.hypot(dx, dy);

    if (d > 8) {
      const moveSpeed = Math.min(maxSpeed * 0.85, d * 2.8);
      p.vx += ((dx / d) * moveSpeed - p.vx) * Math.min(1, dt * 6);
      p.vy += ((dy / d) * moveSpeed - p.vy) * Math.min(1, dt * 6);
      p.facing = Math.atan2(this.ball.y - p.y, this.ball.x - p.x);
    } else {
      p.vx *= 0.84;
      p.vy *= 0.84;
      p.facing = Math.atan2(this.ball.y - p.y, this.ball.x - p.x);
    }
    p.stamina = Math.min(100, p.stamina + 4.2 * dt);
  }

  private updateBallPhysics(dt: number, inCelebration: boolean) {
    if (this.ball.ownerId) {
      this.ball.trail.unshift({ x: this.ball.x, y: this.ball.y });
      if (this.ball.trail.length > 6) this.ball.trail.pop();
      return;
    }

    this.ball.x += this.ball.vx * dt;
    this.ball.y += this.ball.vy * dt;

    // Gravity / vertical arc
    if (this.ball.z > 0 || this.ball.vz !== 0) {
      this.ball.z += this.ball.vz * dt;
      this.ball.vz -= 340 * dt;
      if (this.ball.z <= 0) {
        this.ball.z = 0;
        if (Math.abs(this.ball.vz) > 45) {
          this.ball.vz = -this.ball.vz * 0.48;
          this.ball.vx *= 0.92;
          this.ball.vy *= 0.92;
        } else {
          this.ball.vz = 0;
        }
      }
    }

    // Turf friction
    const drag = this.ball.z > 2 ? Math.pow(0.68, dt) : Math.pow(0.28, dt);
    this.ball.vx *= drag;
    this.ball.vy *= drag;

    this.ball.trail.unshift({ x: this.ball.x, y: this.ball.y });
    if (this.ball.trail.length > 10) this.ball.trail.pop();

    if (inCelebration) {
      // Confine ball softly inside the net
      if (this.ball.x < FIELD_LEFT) {
        this.ball.x = clamp(this.ball.x, FIELD_LEFT - GOAL_DEPTH + 4, FIELD_LEFT - 2);
        this.ball.vx *= -0.35;
      } else if (this.ball.x > FIELD_RIGHT) {
        this.ball.x = clamp(this.ball.x, FIELD_RIGHT + 2, FIELD_RIGHT + GOAL_DEPTH - 4);
        this.ball.vx *= -0.35;
      }
      this.ball.y = clamp(this.ball.y, CENTER_Y - GOAL_HALF_H + 5, CENTER_Y + GOAL_HALF_H - 5);
      return;
    }

    // Goal post & goal line checks
    const inGoalMouthY = Math.abs(this.ball.y - CENTER_Y) < GOAL_HALF_H - 3;
    const hitPostY =
      Math.abs(Math.abs(this.ball.y - CENTER_Y) - GOAL_HALF_H) < 7 && this.ball.z < 52;

    if (this.ball.x <= FIELD_LEFT + 2) {
      if (hitPostY) {
        this.ball.x = FIELD_LEFT + 6;
        this.ball.vx = Math.abs(this.ball.vx) * 0.65;
        this.cameraShake = 7;
        soundEngine.playPostHit();
        this.pushEvent({
          minute: this.getMinute(),
          type: 'post',
          teamId: this.awayClub.id,
          playerName: this.ball.lastTouchPlayerId ? this.findPlayerName(this.ball.lastTouchPlayerId) : 'Woodwork',
          note: 'Rattles the post!',
        });
      } else if (inGoalMouthY) {
        const scoringTeam: 'home' | 'away' = this.attackingRight('home') ? 'away' : 'home';
        this.registerGoal(scoringTeam, 'left');
      } else {
        // Out for goal kick / corner
        this.triggerSetPiece(FIELD_LEFT + 44, CENTER_Y, this.attackingRight('home') ? 'home' : 'away');
      }
      return;
    }

    if (this.ball.x >= FIELD_RIGHT - 2) {
      if (hitPostY) {
        this.ball.x = FIELD_RIGHT - 6;
        this.ball.vx = -Math.abs(this.ball.vx) * 0.65;
        this.cameraShake = 7;
        soundEngine.playPostHit();
        this.pushEvent({
          minute: this.getMinute(),
          type: 'post',
          teamId: this.homeClub.id,
          playerName: this.ball.lastTouchPlayerId ? this.findPlayerName(this.ball.lastTouchPlayerId) : 'Woodwork',
          note: 'Rattles the post!',
        });
      } else if (inGoalMouthY) {
        const scoringTeam: 'home' | 'away' = this.attackingRight('home') ? 'home' : 'away';
        this.registerGoal(scoringTeam, 'right');
      } else {
        this.triggerSetPiece(FIELD_RIGHT - 44, CENTER_Y, this.attackingRight('home') ? 'away' : 'home');
      }
      return;
    }

    // Touchlines
    if (this.ball.y < FIELD_TOP) {
      this.ball.y = FIELD_TOP + 2;
      this.ball.vy = Math.abs(this.ball.vy) * 0.55;
    } else if (this.ball.y > FIELD_BOTTOM) {
      this.ball.y = FIELD_BOTTOM - 2;
      this.ball.vy = -Math.abs(this.ball.vy) * 0.55;
    }
  }

  private triggerSetPiece(rx: number, ry: number, team: 'home' | 'away') {
    this.phase = 'set_piece';
    this.phaseTimer = 0.55;
    this.setPieceRestartX = rx;
    this.setPieceRestartY = ry;
    this.setPieceTeam = team;
    this.ball.ownerId = null;
    this.ball.shotInFlightTeam = null;
  }

  private findPlayerName(playerId: string): string {
    return this.players.find((p) => p.data.id === playerId)?.data.shortName || 'Player';
  }

  private checkPossessionAndSaves() {
    if (this.ball.ownerId) return;
    if (this.ball.z > 34) return;

    const ballSpeed = Math.hypot(this.ball.vx, this.ball.vy);
    for (const p of this.players) {
      if (p.kickCooldown > 0 || p.stunTimer > 0) continue;
      const d = dist(p.x, p.y, this.ball.x, this.ball.y);

      if (p.isGk) {
        const gkSkill = (p.data.attributes.gk || 78) / 100;
        const reach = 20 + gkSkill * 16;
        if (d < reach && this.ball.shotInFlightTeam && this.ball.shotInFlightTeam !== p.team) {
          // Real GK save probability based on shot speed & GK attribute
          const saveProb = clamp(0.42 + gkSkill * 0.44 - ballSpeed * 0.00038, 0.24, 0.88);
          p.diveTimer = 0.36;
          p.diveDirY = this.ball.y >= p.y ? 1 : -1;
          if (Math.random() < saveProb) {
            this.ball.ownerId = p.id;
            this.ball.shotInFlightTeam = null;
            this.ball.lastTouchTeam = p.team;
            this.ball.lastTouchPlayerId = p.data.id;
            p.kickCooldown = 0.65;
            const stats = p.team === 'home' ? this.homeStats : this.awayStats;
            stats.saves += 1;
            const contrib = this.contributions[p.data.id];
            if (contrib) {
              contrib.saves += 1;
              contrib.rating = Math.min(9.8, Number((contrib.rating + 0.35).toFixed(2)));
            }
            const club = p.team === 'home' ? this.homeClub : this.awayClub;
            this.pushEvent({
              minute: this.getMinute(),
              type: 'save',
              teamId: club.id,
              playerName: p.data.shortName,
              note: `Crucial stop by ${p.data.shortName}`,
            });
            soundEngine.playSave();
            return;
          } else {
            // Deflect slightly to prevent instant double-check
            p.kickCooldown = 0.5;
          }
        }
      }

      const controlRadius = p.isGk ? 20 : 18 + (p.data.attributes.dribbling / 100) * 6;
      if (d < controlRadius && ballSpeed < (p.isGk ? 620 : 485)) {
        // Count completed pass if teammate receives
        if (this.ball.lastPasserTeam === p.team && this.ball.lastPasserId && this.ball.lastPasserId !== p.data.id) {
          const stats = p.team === 'home' ? this.homeStats : this.awayStats;
          stats.passesCompleted += 1;
          const passerContrib = this.contributions[this.ball.lastPasserId];
          if (passerContrib) passerContrib.passesCompleted += 1;
        }
        this.ball.ownerId = p.id;
        this.ball.lastTouchTeam = p.team;
        this.ball.lastTouchPlayerId = p.data.id;
        this.ball.shotInFlightTeam = null;
        if (p.team === 'home' && !p.isGk) {
          this.controlledId = p.id;
        }
        return;
      }
    }
  }

  private registerGoal(scoringTeam: 'home' | 'away', side: 'left' | 'right') {
    if (scoringTeam === 'home') this.homeScore += 1;
    else this.awayScore += 1;

    if (side === 'left') this.leftNetRipple = 1;
    else this.rightNetRipple = 1;
    this.cameraShake = 11;

    const club = scoringTeam === 'home' ? this.homeClub : this.awayClub;
    const scorerId = this.ball.lastTouchTeam === scoringTeam ? this.ball.lastTouchPlayerId : null;
    const scorerPlayer = this.players.find((p) => p.team === scoringTeam && p.data.id === scorerId)
      || this.players.filter((p) => p.team === scoringTeam && !p.isGk).sort((a, b) => b.homeAnchorX - a.homeAnchorX)[0];
    const assisterId =
      this.ball.lastPasserTeam === scoringTeam && this.ball.lastPasserId !== scorerPlayer.data.id
        ? this.ball.lastPasserId
        : null;
    const assisterPlayer = assisterId
      ? this.players.find((p) => p.team === scoringTeam && p.data.id === assisterId)
      : undefined;

    const sc = this.contributions[scorerPlayer.data.id];
    if (sc) {
      sc.goals += 1;
      sc.rating = Math.min(9.9, Number((sc.rating + 1.1).toFixed(2)));
    }
    if (assisterPlayer) {
      const ac = this.contributions[assisterPlayer.data.id];
      if (ac) {
        ac.assists += 1;
        ac.rating = Math.min(9.8, Number((ac.rating + 0.65).toFixed(2)));
      }
    }

    const minute = this.getMinute();
    this.pushEvent({
      minute,
      type: 'goal',
      teamId: club.id,
      playerName: scorerPlayer.data.shortName,
      secondaryPlayerName: assisterPlayer?.data.shortName,
      note: assisterPlayer ? `Assisted by ${assisterPlayer.data.shortName}` : 'Superb finish',
    });

    this.setBanner(
      `Goal · ${club.shortName}`,
      `${minute}' ${scorerPlayer.data.name}${assisterPlayer ? ` (ast. ${assisterPlayer.data.shortName})` : ''}`,
      scoringTeam
    );

    // Burst celebration particles in club colors
    const gx = side === 'left' ? FIELD_LEFT : FIELD_RIGHT;
    for (let i = 0; i < 42; i++) {
      const ang = (Math.PI * 2 * i) / 42 + Math.random() * 0.25;
      const spd = 70 + Math.random() * 190;
      this.particles.push({
        x: gx,
        y: CENTER_Y + (Math.random() - 0.5) * 60,
        vx: Math.cos(ang) * spd * (side === 'left' ? 1 : -1),
        vy: Math.sin(ang) * spd - 65,
        life: 1.1 + Math.random() * 0.6,
        maxLife: 1.7,
        color: i % 2 === 0 ? club.primaryColor : club.secondaryColor,
        size: 3 + Math.random() * 4,
      });
    }

    soundEngine.playGoalRoar();
    this.phase = 'goal_celebration';
    this.phaseTimer = 2.0;
    this.ball.ownerId = null;
    this.ball.shotInFlightTeam = null;
    this.pushHud(true);
  }

  private finishMatch() {
    if (this.resultEmitted) return;
    this.resultEmitted = true;
    this.phase = 'fulltime';
    this.setBanner(
      'Full Time',
      `${this.homeClub.shortName} ${this.homeScore} — ${this.awayScore} ${this.awayClub.shortName}`,
      this.homeScore > this.awayScore ? 'home' : this.awayScore > this.homeScore ? 'away' : null
    );
    this.pushEvent({
      minute: 90,
      type: 'fulltime',
      teamId: this.homeClub.id,
      playerName: 'Referee',
      note: `Final whistle · ${this.homeScore}-${this.awayScore}`,
    });
    soundEngine.playWhistle('fulltime');

    // Clean-sheet rating bonus for GKs & defenders
    if (this.awayScore === 0) {
      this.players
        .filter((p) => p.team === 'home' && (p.isGk || p.data.position === 'DEF'))
        .forEach((p) => {
          const c = this.contributions[p.data.id];
          if (c) c.rating = Math.min(9.6, Number((c.rating + 0.65).toFixed(2)));
        });
    }
    if (this.homeScore === 0) {
      this.players
        .filter((p) => p.team === 'away' && (p.isGk || p.data.position === 'DEF'))
        .forEach((p) => {
          const c = this.contributions[p.data.id];
          if (c) c.rating = Math.min(9.6, Number((c.rating + 0.65).toFixed(2)));
        });
    }

    const result: MatchResult = {
      id: `live-${this.homeClub.id}-${this.awayClub.id}-${Date.now()}`,
      homeClubId: this.homeClub.id,
      awayClubId: this.awayClub.id,
      homeGoals: this.homeScore,
      awayGoals: this.awayScore,
      matchday: this.config.matchday,
      events: [...this.events].reverse(),
      homeStats: { ...this.homeStats },
      awayStats: { ...this.awayStats },
      playerContributions: { ...this.contributions },
      playedAt: new Date().toISOString(),
      wasSimulated: this.isSimMode,
    };

    this.pushHud(true);
    this.onMatchComplete(result);
  }

  private pushHud(force: boolean) {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 90) return;
    this.lastHudPush = now;

    const ctrl = this.getControlledPlayer() || this.players[0];
    const owner = this.getBallOwner();
    this.onHudUpdate({
      phase: this.phase,
      minute: this.getMinute(),
      addedTime: this.addedTime,
      homeScore: this.homeScore,
      awayScore: this.awayScore,
      homeStats: { ...this.homeStats },
      awayStats: { ...this.awayStats },
      events: [...this.events],
      controlledPlayerName: ctrl?.data.shortName || '',
      controlledPlayerNumber: ctrl?.data.number || 0,
      controlledPlayerStamina: Math.round(ctrl?.stamina ?? 100),
      ballOwnerName: owner?.data.shortName || null,
      ballOwnerTeam: owner?.team || null,
      userMentality: this.userMentality,
      isSimMode: this.isSimMode,
      simSpeed: this.simSpeed,
      paused: this.paused,
      bannerText: this.bannerText,
      bannerSub: this.bannerSub,
      bannerTeam: this.bannerTeam,
      shotCharge: this.shotCharge,
      homeOnPitchIds: this.players.filter((p) => p.team === 'home').map((p) => p.data.id),
      awayOnPitchIds: this.players.filter((p) => p.team === 'away').map((p) => p.data.id),
      subsUsed: this.subsUsed,
      maxSubs: this.maxSubs,
    });
  }

  public setDebugOverlay(enabled: boolean) {
    this.debugOverlay = enabled;
  }

  public isDebugOverlayEnabled(): boolean {
    return this.debugOverlay;
  }

  public debugAddGoal(team: 'home' | 'away') {
    if (this.phase === 'fulltime') return;
    const attackingRight = this.attackingRight(team);
    const side: 'left' | 'right' = attackingRight ? 'right' : 'left';
    const striker =
      this.players
        .filter((p) => p.team === team && !p.isGk)
        .sort((a, b) => b.homeAnchorX - a.homeAnchorX)[0] || this.players[0];
    if (striker) {
      this.ball.lastTouchTeam = team;
      this.ball.lastTouchPlayerId = striker.data.id;
    }
    this.registerGoal(team, side);
  }

  public debugSetClockMinute(targetMinute: number) {
    const clamped = clamp(targetMinute, 1, 89);
    const halfDur = this.totalRealMatchSeconds / 2;
    if (clamped <= 45) {
      this.half = 1;
      this.matchSecondsElapsed = ((clamped - 1) / 45) * halfDur;
      if (this.phase === 'halftime' || this.phase === 'kickoff') {
        this.phase = 'first_half';
      }
    } else {
      this.half = 2;
      this.matchSecondsElapsed = halfDur + ((clamped - 46) / 45) * halfDur;
      if (this.phase === 'halftime' || this.phase === 'kickoff') {
        this.phase = 'second_half';
      }
    }
    this.setBanner(null, null, null);
    this.pushHud(true);
  }

  public debugRefillStamina() {
    for (const p of this.players) {
      p.stamina = 100;
    }
    this.pushHud(true);
  }

  public getDebugState() {
    const ctrl = this.getControlledPlayer();
    const owner = this.getBallOwner();
    return {
      phase: this.phase,
      half: this.half,
      minute: this.getMinute(),
      score: `${this.homeScore}-${this.awayScore}`,
      simMode: this.isSimMode,
      simSpeed: this.simSpeed,
      paused: this.paused,
      mentality: this.userMentality,
      ball: {
        x: Math.round(this.ball.x),
        y: Math.round(this.ball.y),
        z: Math.round(this.ball.z),
        vx: Math.round(this.ball.vx),
        vy: Math.round(this.ball.vy),
        owner: owner?.data.shortName || null,
      },
      controlled: ctrl
        ? {
            name: ctrl.data.shortName,
            number: ctrl.data.number,
            x: Math.round(ctrl.x),
            y: Math.round(ctrl.y),
            stamina: Math.round(ctrl.stamina),
            pace: ctrl.data.attributes.pace,
            shooting: ctrl.data.attributes.shooting,
            dribbling: ctrl.data.attributes.dribbling,
          }
        : null,
      entities: this.players.length + this.particles.length,
    };
  }

  public render(ctx: CanvasRenderingContext2D) {
    ctx.save();
    if (this.cameraShake > 0.2) {
      const sx = (Math.random() - 0.5) * this.cameraShake;
      const sy = (Math.random() - 0.5) * this.cameraShake;
      ctx.translate(sx, sy);
    }

    // 1. Stadium apron background
    ctx.fillStyle = '#0e1714';
    ctx.fillRect(0, 0, PITCH_W, PITCH_H);

    // 2. Alternating mowed emerald grass stripes
    const stripes = 14;
    const sw = FIELD_W / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#1b6e42' : '#18633b';
      ctx.fillRect(FIELD_LEFT + i * sw, FIELD_TOP, sw + 0.5, FIELD_H);
    }

    // Subtle stadium border turf apron
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    ctx.strokeRect(FIELD_LEFT - 14, FIELD_TOP - 14, FIELD_W + 28, FIELD_H + 28);

    // 3. Crisp Premier League pitch chalk lines
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(FIELD_LEFT, FIELD_TOP, FIELD_W, FIELD_H);

    // Halfway line & center circle
    ctx.beginPath();
    ctx.moveTo(CENTER_X, FIELD_TOP);
    ctx.lineTo(CENTER_X, FIELD_BOTTOM);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, 76, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(248,250,252,0.9)';
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Penalty boxes & 6-yard boxes
    const penW = 138;
    const penH = 336;
    const sixW = 46;
    const sixH = 152;
    ctx.strokeRect(FIELD_LEFT, CENTER_Y - penH / 2, penW, penH);
    ctx.strokeRect(FIELD_RIGHT - penW, CENTER_Y - penH / 2, penW, penH);
    ctx.strokeRect(FIELD_LEFT, CENTER_Y - sixH / 2, sixW, sixH);
    ctx.strokeRect(FIELD_RIGHT - sixW, CENTER_Y - sixH / 2, sixW, sixH);

    // Penalty spots & arcs
    ctx.beginPath();
    ctx.arc(FIELD_LEFT + 92, CENTER_Y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(FIELD_RIGHT - 92, CENTER_Y, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(FIELD_LEFT + 92, CENTER_Y, 64, -0.78, 0.78);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(FIELD_RIGHT - 92, CENTER_Y, 64, Math.PI - 0.78, Math.PI + 0.78);
    ctx.stroke();

    // Corner arcs
    const cr = 11;
    ctx.beginPath();
    ctx.arc(FIELD_LEFT, FIELD_TOP, cr, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(FIELD_RIGHT, FIELD_TOP, cr, Math.PI / 2, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(FIELD_LEFT, FIELD_BOTTOM, cr, -Math.PI / 2, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(FIELD_RIGHT, FIELD_BOTTOM, cr, Math.PI, Math.PI * 1.5);
    ctx.stroke();

    // 4. Goal nets with ripple physics
    this.drawGoalNet(ctx, 'left', this.leftNetRipple);
    this.drawGoalNet(ctx, 'right', this.rightNetRipple);

    // Subtle directional floodlight sheen
    const grad = ctx.createRadialGradient(CENTER_X, CENTER_Y, 120, CENTER_X, CENTER_Y, 620);
    grad.addColorStop(0, 'rgba(255,255,255,0.05)');
    grad.addColorStop(1, 'rgba(5,12,10,0.34)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, PITCH_W, PITCH_H);

    // 5. Ball motion trail
    if (this.ball.trail.length > 2 && !this.ball.ownerId) {
      for (let i = 1; i < this.ball.trail.length; i++) {
        const pt = this.ball.trail[i];
        const alpha = (1 - i / this.ball.trail.length) * 0.28;
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(1.5, 5 - i * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6. Players (sorted by Y for clean overlapping shadows)
    const owner = this.getBallOwner();
    const sorted = [...this.players].sort((a, b) => a.y - b.y);
    for (const p of sorted) {
      const isCtrl =
        !this.isSimMode &&
        p.team === 'home' &&
        (owner?.team === 'home' ? p.id === owner.id : p.id === this.controlledId);
      this.drawPlayer(ctx, p, isCtrl, owner?.id === p.id);
    }

    // 7. Match Football with elevated shadow
    const ballShadowScale = Math.max(0.5, 1 - this.ball.z / 110);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(this.ball.x + 2, this.ball.y + 4, 6 * ballShadowScale, 4 * ballShadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    const by = this.ball.y - this.ball.z * 0.48;
    const br = 5.8 + this.ball.z * 0.032;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(this.ball.x, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Classic panel accents
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(this.ball.x - 1.5, by - 1, 1.8, 0, Math.PI * 2);
    ctx.arc(this.ball.x + 2.2, by + 1.4, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // 8. Confetti / celebration particles
    for (const pt of this.particles) {
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, pt.size, pt.size * 0.7);
    }
    ctx.globalAlpha = 1;

    // 9. Optional live debug overlay (anchors, velocity vectors, tackle/GK hitboxes)
    if (this.debugOverlay) {
      this.renderDebugOverlay(ctx);
    }

    ctx.restore();
  }

  private renderDebugOverlay(ctx: CanvasRenderingContext2D) {
    ctx.save();
    for (const p of this.players) {
      const anchor = this.anchorToWorld(p.team, p.homeAnchorX, p.homeAnchorY);
      const col = p.team === 'home' ? 'rgba(16, 185, 129, 0.55)' : 'rgba(245, 158, 11, 0.55)';

      // Formation anchor tether line
      ctx.strokeStyle = col;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(anchor.x, anchor.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Anchor dot
      ctx.fillStyle = col;
      ctx.fillRect(anchor.x - 2, anchor.y - 2, 4, 4);

      // Velocity vector arrow
      if (Math.hypot(p.vx, p.vy) > 6) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.vx * 0.22, p.y + p.vy * 0.22);
        ctx.stroke();
      }

      // Hitbox / GK save reach radius
      if (p.isGk) {
        const reach = 20 + ((p.data.attributes.gk || 78) / 100) * 16;
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, reach, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.id === this.controlledId) {
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 36, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Ball velocity vector + coordinates
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.ball.x, this.ball.y);
    ctx.lineTo(this.ball.x + this.ball.vx * 0.18, this.ball.y + this.ball.vy * 0.18);
    ctx.stroke();

    ctx.fillStyle = 'rgba(11,15,20,0.85)';
    ctx.fillRect(FIELD_LEFT + 6, FIELD_TOP + 6, 224, 38);
    ctx.fillStyle = '#10b981';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      `DEBUG BALL (${Math.round(this.ball.x)}, ${Math.round(this.ball.y)}, z:${Math.round(this.ball.z)})`,
      FIELD_LEFT + 12,
      FIELD_TOP + 12
    );
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(
      `VEL (${Math.round(this.ball.vx)}, ${Math.round(this.ball.vy)}) · ${this.phase}`,
      FIELD_LEFT + 12,
      FIELD_TOP + 27
    );
    ctx.restore();
  }

  private drawGoalNet(ctx: CanvasRenderingContext2D, side: 'left' | 'right', ripple: number) {
    const gx = side === 'left' ? FIELD_LEFT - GOAL_DEPTH : FIELD_RIGHT;
    const topY = CENTER_Y - GOAL_HALF_H;
    const h = GOAL_HALF_H * 2;
    const bulge = ripple * (side === 'left' ? -8 : 8);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.1)';
    ctx.beginPath();
    ctx.rect(gx + Math.min(0, bulge), topY, GOAL_DEPTH + Math.abs(bulge), h);
    ctx.fill();

    ctx.strokeStyle = 'rgba(248, 250, 252, 0.32)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= GOAL_DEPTH; x += 6) {
      ctx.beginPath();
      ctx.moveTo(gx + x, topY);
      ctx.quadraticCurveTo(gx + x + bulge * 0.7, CENTER_Y, gx + x, topY + h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 8) {
      ctx.beginPath();
      ctx.moveTo(gx, topY + y);
      ctx.lineTo(gx + GOAL_DEPTH + bulge * 0.5, topY + y);
      ctx.stroke();
    }

    // Crisp goalposts
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.2;
    ctx.strokeRect(gx, topY, GOAL_DEPTH, h);
  }

  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    p: SimPlayer,
    isControlled: boolean,
    hasBall: boolean
  ) {
    const r = p.isGk ? 13 : 12.2;
    const primary = p.isGk
      ? p.team === 'home'
        ? this.homeClub.gkColor
        : this.awayClub.gkColor
      : p.team === 'home'
        ? this.homeClub.primaryColor
        : this.awayKitPrimary;
    const secondary =
      p.team === 'home' ? this.homeClub.secondaryColor : this.awayKitSecondary;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 8, r * 0.92, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Active player selection ring & shot power arc
    if (isControlled) {
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 6.5, 0, Math.PI * 2);
      ctx.stroke();

      // Tiny direction triangle indicating aim/facing
      const ax = p.x + Math.cos(p.facing) * (r + 12);
      const ay = p.y + Math.sin(p.facing) * (r + 12);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(ax, ay, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Shot charge bar underneath feet
      if (this.shotCharge > 0.02 && hasBall) {
        const bw = 38;
        const bh = 5;
        ctx.fillStyle = 'rgba(11,15,20,0.85)';
        ctx.fillRect(p.x - bw / 2, p.y + r + 10, bw, bh);
        const fillCol =
          this.shotCharge > 0.88 ? '#ef4444' : this.shotCharge > 0.55 ? '#10b981' : '#f59e0b';
        ctx.fillStyle = fillCol;
        ctx.fillRect(p.x - bw / 2, p.y + r + 10, bw * this.shotCharge, bh);
      }
    } else if (hasBall) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player kit disc
    ctx.fillStyle = primary;
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Shirt number
    ctx.fillStyle = hexContrastText(primary);
    ctx.font = '700 10.5px "Barlow Condensed", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.data.number), p.x, p.y + 0.5);

    // Show clean subtle nameplate for controlled player & ball carrier only
    if (isControlled || hasBall) {
      ctx.font = '600 10px "Plus Jakarta Sans", system-ui, sans-serif';
      const label = p.data.shortName;
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(11,15,20,0.78)';
      ctx.fillRect(p.x - tw / 2 - 4, p.y - r - 17, tw + 8, 13);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(label, p.x, p.y - r - 10);
    }
  }
}
