import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { AppealDraftInput, PlayerTag, Reel } from '@appeal-hub/contracts';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { firebaseAuth, firebaseConfigured, googleProvider } from './firebase.js';
import { ChatDrawer } from './chat/ChatDrawer.js';
import { registerCommunityAppealTool, registerReadOnlyTools } from './webmcp/readOnlyTools.js';
import './styles.css';

type PlayerFilter = PlayerTag | 'All';
type ReelResponse = { reels: Reel[] };
type AppealAuditEvent = { at: string; outcome: 'input-rejected' | 'consent-error' | 'cancelled' | 'saved'; reelId?: string };

const voterFallbackId = crypto.randomUUID();

function getVoterId(): string {
  try {
    const storedId = window.localStorage.getItem('appeal-hub-voter-id');
    if (storedId) return storedId;
    const newId = crypto.randomUUID();
    window.localStorage.setItem('appeal-hub-voter-id', newId);
    return newId;
  } catch {
    return voterFallbackId;
  }
}

function App() {
  const [playerFilter, setPlayerFilter] = useState<PlayerFilter>('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [availableStages, setAvailableStages] = useState<string[]>([]);
  const [reels, setReels] = useState<Reel[]>([]);
  const [activeReelId, setActiveReelId] = useState<string | null>(null);
  const [endorsedIds, setEndorsedIds] = useState<Set<string>>(() => new Set());
  const [busyReelId, setBusyReelId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState('');
  const [actionError, setActionError] = useState('');
  const [appealDraft, setAppealDraft] = useState<AppealDraftInput | null>(null);
  const [appealAudit, setAppealAudit] = useState<AppealAuditEvent[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef(new Map<string, HTMLVideoElement>());

  useEffect(() => {
    if (!firebaseAuth) return;
    return onAuthStateChanged(firebaseAuth, setUser);
  }, []);

  async function handleGoogleSignIn() {
    if (!firebaseAuth) return;
    setActionError('');
    try {
      const credential = await signInWithPopup(firebaseAuth, googleProvider);
      const token = await credential.user.getIdToken();
      const response = await fetch('/api/v3/auth/session', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Google sign-in succeeded, but API token verification failed. Check Firebase server configuration.');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Google sign-in failed.');
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      registerReadOnlyTools(controller.signal),
      registerCommunityAppealTool(controller.signal, setAppealDraft, (event) => {
        setAppealAudit((events) => [event, ...events].slice(0, 20));
      }),
    ]).catch(() => {
      // A browser without the experimental WebMCP API keeps the human UI fully usable.
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (playerFilter !== 'All') params.set('playerTag', playerFilter);
    if (stageFilter !== 'All') params.set('tournamentStage', stageFilter);

    setLoading(true);
    setFeedError('');
    fetch(`/api/v2/reels${params.size ? `?${params.toString()}` : ''}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('The evidence feed could not be loaded.');
        return (await response.json()) as ReelResponse;
      })
      .then((data) => {
        setReels(data.reels);
        if (playerFilter === 'All' && stageFilter === 'All') {
          setAvailableStages([...new Set(data.reels.map((reel) => reel.tournamentStage))].sort());
        }
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setFeedError(error instanceof Error ? error.message : 'Something went wrong loading the feed.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [playerFilter, stageFilter]);

  useEffect(() => {
    const feed = feedRef.current;
    if (!feed || reels.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const mostVisible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];
        const id = mostVisible?.target.getAttribute('data-reel-id');
        if (id) setActiveReelId(id);
      },
      { root: feed, threshold: [0.35, 0.6, 0.85] },
    );

    feed.querySelectorAll<HTMLElement>('[data-reel-id]').forEach((reel) => observer.observe(reel));
    return () => observer.disconnect();
  }, [reels]);

  useEffect(() => {
    videoRefs.current.forEach((video, reelId) => {
      if (reelId === activeReelId) {
        void video.play().catch(() => {
          // Autoplay can be blocked by browser policy; native controls remain available.
        });
      } else {
        video.pause();
      }
    });
  }, [activeReelId, reels]);

  async function endorse(reelId: string) {
    if (endorsedIds.has(reelId)) return;
    setActionError('');
    setBusyReelId(reelId);
    try {
      const response = await fetch(`/api/v2/reels/${reelId}/endorse`, {
        method: 'PATCH',
        headers: { 'x-voter-id': getVoterId() },
      });
      if (response.status === 409) {
        setEndorsedIds((current) => new Set(current).add(reelId));
        return;
      }
      if (!response.ok) throw new Error('Your endorsement could not be saved. Please try again.');
      const result = (await response.json()) as { endorseCount: number };
      setReels((current) => current.map((reel) =>
        reel.id === reelId ? { ...reel, endorseCount: result.endorseCount } : reel,
      ));
      setEndorsedIds((current) => new Set(current).add(reelId));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Your endorsement could not be saved.');
    } finally {
      setBusyReelId(null);
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Community Appeal Hub home">
          <span className="brand-mark" aria-hidden="true">CA</span>
          <span><strong>Community Appeal</strong><small>Evidence reels</small></span>
        </a>
        <div className="filters" role="group" aria-label="Filter evidence reels">
          <div className="tag-filter" aria-label="Filter by player">
            {(['All', 'Himass', 'TanVuu'] as const).map((tag) => (
              <button
                className="filter-button"
                type="button"
                key={tag}
                aria-pressed={playerFilter === tag}
                onClick={() => setPlayerFilter(tag)}
              >
                {tag === 'All' ? 'All players' : tag}
              </button>
            ))}
          </div>
          <label className="stage-select">
            <span className="sr-only">Tournament stage</span>
            <select value={stageFilter} onChange={(event) => setStageFilter(event.target.value)}>
              <option value="All">All stages</option>
              {availableStages.map((stage) => <option key={stage} value={stage}>{stage}</option>)}
            </select>
          </label>
          {user ? (
            <div className="auth-control">
              <span className="auth-user">{user.displayName ?? user.email}</span>
              <button className="auth-button" type="button" onClick={() => firebaseAuth && void signOut(firebaseAuth)}>Sign out</button>
            </div>
          ) : (
            <button className="auth-button" type="button" disabled={!firebaseConfigured || !firebaseAuth} onClick={() => void handleGoogleSignIn()}>
              {firebaseConfigured ? 'Sign in with Google' : 'Firebase setup required'}
            </button>
          )}
        </div>
      </header>

      <button className="chat-launcher" type="button" aria-expanded={chatOpen} aria-controls="community-chat" onClick={() => setChatOpen((open) => !open)}>
        {chatOpen ? 'Close chat' : 'Open community chat'}
      </button>
      {chatOpen && <div id="community-chat"><ChatDrawer user={user} onSignIn={() => void handleGoogleSignIn()} onClose={() => setChatOpen(false)} /></div>}

      {appealDraft && (
        <aside className="appeal-draft-card" aria-label="Saved community appeal draft" aria-live="polite">
          <div className="appeal-draft-heading">
            <strong>Appeal draft saved</strong>
            <button type="button" aria-label="Discard appeal draft" onClick={() => setAppealDraft(null)}>Discard</button>
          </div>
          <p><span>Reel:</span> {appealDraft.reelId}</p>
          <p>{appealDraft.message}</p>
          <small>Draft only · not submitted · user-provided text</small>
        </aside>
      )}
      {appealAudit.length > 0 && (
        <details className="appeal-audit-panel">
          <summary>Appeal write audit ({appealAudit.length})</summary>
          <ul>
            {appealAudit.map((event, index) => (
              <li key={`${event.at}-${index}`}>
                <time dateTime={event.at}>{new Date(event.at).toLocaleTimeString()}</time>
                {' · '}{event.outcome}{event.reelId ? ` · reel ${event.reelId}` : ''}
              </li>
            ))}
          </ul>
          <small>Audit contains status and reel ID only; draft text is not logged.</small>
        </details>
      )}

      <div className="feed" id="top" ref={feedRef} aria-label="Evidence reels">
        {loading && <div className="feed-state" role="status">Loading evidence…</div>}
        {!loading && feedError && <div className="feed-state" role="alert">{feedError}</div>}
        {!loading && !feedError && reels.length === 0 && (
          <div className="feed-state empty-state">
            <div className="case-art">
              <img
                src="/images/case-thumbnail.jpg"
                alt="News thumbnail about the PUBG sanctions for Himass and TanVuu; context image, not match footage."
              />
            </div>
            <div className="empty-state-copy">
              <p className="case-kicker">HIMASS POV SAMPLE · PGS 7 2026</p>
              <h1>Survival Stage · 30:00</h1>
              <p>30-second excerpt from Himass's public PGS 7 Survival Stage POV. This is gameplay UI footage for the reel demo, not PUBG Asia Stars Day 1 evidence or verified telemetry.</p>
              <div className="source-video">
                <iframe
                  src="https://www.youtube-nocookie.com/embed/a0Inv7JgUSQ?start=1800&end=1830&rel=0"
                  title="30-second Himass POV sample from PGS 7 Survival Stage"
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
              <div className="source-footer">
                <span className="context-note">Himass POV · PGS 7, not the Asia Stars case match</span>
                <a href="https://www.youtube.com/watch?v=a0Inv7JgUSQ&amp;t=1800s" target="_blank" rel="noreferrer">Open source at 30:00 ↗</a>
              </div>
              <span className="context-note">The news thumbnail above is case context only, not match evidence.</span>
            </div>
          </div>
        )}
        {!loading && !feedError && reels.map((reel) => (
          <article className="reel" key={reel.id} data-reel-id={reel.id}>
            <video
              className="reel-video"
              ref={(node) => {
                if (node) videoRefs.current.set(reel.id, node);
                else videoRefs.current.delete(reel.id);
              }}
              src={reel.videoUrl}
              muted
              loop
              playsInline
              controls
              preload="metadata"
              aria-label={`Evidence clip: ${reel.title}`}
            />
            <div className="reel-shade" aria-hidden="true" />
            <div className="reel-copy">
              <div className="reel-tags">
                {reel.playerTags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}
                <span className="tag tag-stage">{reel.tournamentStage}</span>
              </div>
              <h1>{reel.title}</h1>
              <p>{reel.description}</p>
              <div className="telemetry" aria-label={`Telemetry for ${reel.title}`}>
                <span className="live-dot" aria-hidden="true" />
                <div className="telemetry-track" aria-hidden="true">
                  <span>FRAME TELEMETRY · VERIFIED CLIP · SYNC CHECK · </span>
                  <span>FRAME TELEMETRY · VERIFIED CLIP · SYNC CHECK · </span>
                </div>
                <dl className="telemetry-values">
                  <div><dt>FPS</dt><dd>{reel.telemetry.fps}</dd></div>
                  <div><dt>VERT. RECOIL</dt><dd>{reel.telemetry.verticalRecoilDeg.toFixed(1)}°</dd></div>
                  <div><dt>SYNC OFFSET</dt><dd>{reel.telemetry.syncOffsetMs} ms</dd></div>
                </dl>
              </div>
            </div>
            <div className="reel-actions">
              <button
                className="endorse-button"
                type="button"
                aria-pressed={endorsedIds.has(reel.id)}
                aria-label={`${endorsedIds.has(reel.id) ? 'Endorsed' : 'Endorse'} ${reel.title}; ${reel.endorseCount} endorsements`}
                disabled={busyReelId === reel.id || endorsedIds.has(reel.id)}
                onClick={() => void endorse(reel.id)}
              >
                <span aria-hidden="true">{endorsedIds.has(reel.id) ? '♥' : '♡'}</span>
                <strong>{reel.endorseCount}</strong>
                <small>Endorse</small>
              </button>
              <span className="active-indicator" aria-hidden="true">{activeReelId === reel.id ? '●' : '○'}</span>
            </div>
          </article>
        ))}
      </div>
      <div className="error-toast" role="status" aria-live="polite">{actionError}</div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
