import React, { useEffect, useRef, useState } from 'react';
import { Bug } from 'lucide-react';
import {
  ActiveMatchState,
  AppView,
  Fixture,
  MatchConfig,
  MatchResult,
  SeasonSave,
} from './types/football';
import { CLUB_BY_ID, EPL_CLUBS } from './data/eplClubs';
import { getClubPlayers } from './data/eplPlayers';
import {
  applyResultToSeason,
  createNewSeason,
  simulateRestOfMatchday,
} from './utils/seasonEngine';
import { debugLogger } from './utils/debugLog';
import { FootballMatchEngine } from './engine/matchEngine';
import { MatchHubView } from './components/MatchHubView';
import { LiveMatchView } from './components/LiveMatchView';
import { SeasonView } from './components/SeasonView';
import { ClubsView } from './components/ClubsView';
import { PlayersView } from './components/PlayersView';
import { PenaltyShootoutView } from './components/PenaltyShootoutView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { DebugPanel } from './components/DebugPanel';
import { useOnlineStatus } from './hooks/useOnlineStatus';

const STORAGE_KEY = 'touchline_epl_season_v1';

function loadInitialSeason(): SeasonSave {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SeasonSave;
      if (parsed && parsed.fixtures?.length > 0 && parsed.standings && parsed.userClubId) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return createNewSeason('ars', 'Pro', 3);
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'match', label: 'Match' },
  { id: 'season', label: 'Season' },
  { id: 'clubs', label: 'Clubs' },
  { id: 'players', label: 'Players' },
  { id: 'penalties', label: 'Penalties' },
];

export default function App() {
  const isOnline = useOnlineStatus();
  const [view, setView] = useState<AppView>('match');
  const [season, setSeason] = useState<SeasonSave>(loadInitialSeason);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [matchKey, setMatchKey] = useState(0);
  const [debugOpen, setDebugOpen] = useState(false);
  const activeEngineRef = useRef<FootballMatchEngine | null>(null);

  useEffect(() => {
    debugLogger.installGlobalHandlers();
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyD') {
        e.preventDefault();
        setDebugOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  const [activeMatch, setActiveMatch] = useState<ActiveMatchState>({
    status: 'idle',
    config: {
      homeClubId: 'ars',
      awayClubId: 'mci',
      difficulty: 'Pro',
      matchLength: 3,
      mode: 'friendly',
      mentality: 'Attacking',
    },
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(season));
    } catch {
      // ignore storage quota errors
    }
  }, [season]);

  const startMatch = (config: MatchConfig) => {
    setMatchKey((k) => k + 1);
    setActiveMatch({ status: 'playing', config });
    setView('match');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlayFixture = (fixture: Fixture, extra?: Partial<MatchConfig>) => {
    const homeClub = CLUB_BY_ID[fixture.homeClubId] || EPL_CLUBS[0];
    startMatch({
      homeClubId: fixture.homeClubId,
      awayClubId: fixture.awayClubId,
      difficulty: season.difficulty,
      matchLength: season.matchLength,
      mode: 'season',
      fixtureId: fixture.id,
      matchday: fixture.matchday,
      mentality: homeClub.mentality,
      ...extra,
    });
  };

  const handleMatchComplete = (result: MatchResult) => {
    if (activeMatch.config.mode === 'season') {
      setSeason((prev) => {
        const afterMatch = applyResultToSeason(prev, result, activeMatch.config.fixtureId);
        // If matchday isn't complete yet, simulate the remaining fixtures for the week
        if (afterMatch.currentMatchday === prev.currentMatchday) {
          return simulateRestOfMatchday(afterMatch);
        }
        return afterMatch;
      });
    }
  };

  const handleSimulateMatchday = () => {
    setSeason((prev) => simulateRestOfMatchday(prev));
  };

  const handleStartNewSeason = (clubId: string) => {
    setSeason(createNewSeason(clubId, season.difficulty, season.matchLength));
  };

  const handleInspectPlayer = (playerId: string) => {
    setSelectedPlayerId(playerId);
    setView('players');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlayAsClub = (clubId: string) => {
    const opponent =
      EPL_CLUBS.find((c) => c.id !== clubId && c.overallRating >= 80) ||
      EPL_CLUBS.find((c) => c.id !== clubId) ||
      EPL_CLUBS[0];
    const home = CLUB_BY_ID[clubId] || EPL_CLUBS[0];
    startMatch({
      homeClubId: clubId,
      awayClubId: opponent.id,
      difficulty: 'Pro',
      matchLength: 3,
      mode: 'friendly',
      mentality: home.mentality,
    });
  };

  const handlePrimaryHeaderAction = () => {
    if (activeMatch.status === 'playing' && view !== 'match') {
      setView('match');
      return;
    }
    const home = CLUB_BY_ID[season.userClubId] || EPL_CLUBS[0];
    const away =
      EPL_CLUBS.find((c) => c.id !== home.id && (c.id === 'mci' || c.id === 'liv' || c.id === 'ars')) ||
      EPL_CLUBS[1];
    startMatch({
      homeClubId: home.id,
      awayClubId: away.id,
      difficulty: season.difficulty,
      matchLength: season.matchLength,
      mode: 'friendly',
      mentality: home.mentality,
    });
  };

  const isPlayingMatch = view === 'match' && activeMatch.status === 'playing';

  return (
    <div className="min-h-screen flex flex-col bg-[#0b0f14] text-[#f1f5f9]">
      {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-[#1c2633] bg-[#0b0f14]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1380px] items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-element display wordmark */}
          <button
            onClick={() => setView('match')}
            className="font-display text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Touchline
          </button>

          {/* Zone 2: 5 clean single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setView(item.id);
                    window.scrollTo({ top: 0 });
                  }}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'border-emerald-500 text-white'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            onClick={handlePrimaryHeaderAction}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeMatch.status === 'playing' && view !== 'match' ? 'Resume Match' : 'Kickoff'}
          </button>
        </div>

        {/* Mobile compact nav strip */}
        <nav className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-[#17202b] px-4 py-2 text-xs font-medium">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={`whitespace-nowrap shrink-0 pb-0.5 border-b ${
                view === item.id
                  ? 'border-emerald-500 text-white'
                  : 'border-transparent text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {isPlayingMatch ? (
          <LiveMatchView
            key={matchKey}
            homeClub={CLUB_BY_ID[activeMatch.config.homeClubId] || EPL_CLUBS[0]}
            awayClub={CLUB_BY_ID[activeMatch.config.awayClubId] || EPL_CLUBS[1]}
            homePlayers={getClubPlayers(activeMatch.config.homeClubId)}
            awayPlayers={getClubPlayers(activeMatch.config.awayClubId)}
            config={activeMatch.config}
            onExit={() =>
              setActiveMatch((prev) => ({
                ...prev,
                status: 'idle',
              }))
            }
            onComplete={handleMatchComplete}
            onPlayAgain={() => {
              setMatchKey((k) => k + 1);
            }}
            onOpenSeason={() => {
              setActiveMatch((prev) => ({ ...prev, status: 'idle' }));
              setView('season');
            }}
            onEngineChange={(eng) => {
              activeEngineRef.current = eng;
            }}
          />
        ) : view === 'match' ? (
          <MatchHubView
            defaultHomeId={season.userClubId}
            onStartMatch={startMatch}
            onOpenSeason={() => setView('season')}
            onOpenPenalties={() => setView('penalties')}
            onInspectPlayer={handleInspectPlayer}
          />
        ) : view === 'season' ? (
          <SeasonView
            season={season}
            onPlayFixture={handlePlayFixture}
            onSimulateMatchday={handleSimulateMatchday}
            onStartNewSeason={handleStartNewSeason}
            onInspectPlayer={handleInspectPlayer}
          />
        ) : view === 'clubs' ? (
          <ClubsView
            playerDeltas={season.playerDeltas}
            onPlayAsClub={handlePlayAsClub}
            onInspectPlayer={handleInspectPlayer}
          />
        ) : view === 'players' ? (
          <PlayersView
            playerDeltas={season.playerDeltas}
            selectedPlayerId={selectedPlayerId}
            onSelectPlayer={setSelectedPlayerId}
          />
        ) : (
          <PenaltyShootoutView initialClubId={season.userClubId} />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      {!isPlayingMatch && (
        <footer className="mt-16 border-t border-[#1c2633] py-6">
          <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6">
            <span>Touchline · Debug Build · English Premier League</span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDebugOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#232f3e] bg-[#121821] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-[#18202c] hover:text-white cursor-pointer"
              >
                <Bug className="h-3.5 w-3.5 text-emerald-400" />
                Debug
              </button>
              <PWAInstallButton variant="subtle" />
            </div>
          </div>
        </footer>
      )}

      {/* Floating Debug Toggle */}
      {!debugOpen && (
        <button
          onClick={() => setDebugOpen(true)}
          title="Open Debug Inspector (Ctrl+Shift+D)"
          className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 rounded-lg border border-[#2a3849] bg-[#121821]/92 px-3 py-2 text-xs font-medium text-slate-200 shadow-lg backdrop-blur-sm transition-colors hover:border-emerald-500/60 hover:text-white cursor-pointer"
        >
          <Bug className="h-3.5 w-3.5 text-emerald-400" />
          Debug
        </button>
      )}

      <DebugPanel
        open={debugOpen}
        onClose={() => setDebugOpen(false)}
        engineRef={activeEngineRef}
        season={season}
        storageKey={STORAGE_KEY}
        onResetStorage={() => {
          try {
            localStorage.removeItem(STORAGE_KEY);
          } catch {
            // ignore
          }
          setSeason(createNewSeason('ars', 'Pro', 3));
        }}
        isOnline={isOnline}
        activeView={isPlayingMatch ? 'live-match' : view}
      />

      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 rounded-lg border border-amber-500/40 bg-[#121821] px-3.5 py-2 text-xs font-medium text-amber-300">
          Offline mode — cached data active
        </div>
      )}
    </div>
  );
}
