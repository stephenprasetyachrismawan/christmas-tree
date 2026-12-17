import { useEffect, useState } from 'react';
import { joinGroupByCode, subscribeAuth } from './services/store';
import { LoginScreen } from './components/LoginScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { WorkspaceScreen } from './components/WorkspaceScreen';
import type { UserProfile } from './types';

function readJoinCodeFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('join');
    return code ? code.trim().toUpperCase() : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeGroupCode, setActiveGroupCode] = useState<string | null>(null);
  const [pendingJoinCode, setPendingJoinCode] = useState<string | null>(() =>
    readJoinCodeFromUrl()
  );
  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    const onSyncError = (event: Event) => setJoinError((event as CustomEvent<string>).detail);
    window.addEventListener('everglow-sync-error', onSyncError);
    return () => window.removeEventListener('everglow-sync-error', onSyncError);
  }, []);

  useEffect(() => {
    return subscribeAuth((u) => {
      setUser(u);
      setAuthReady(true);
      if (!u) {
        setActiveGroupCode(null);
      }
    });
  }, []);

  // Auto-join group if user arrived via ?join=GLOW-XXXX invite link
  useEffect(() => {
    if (!user || !pendingJoinCode) return;
    let active = true;
    joinGroupByCode(user, pendingJoinCode)
      .then((code) => {
        if (!active) return;
        setActiveGroupCode(code);
        setPendingJoinCode(null);
        // Clean ?join param from URL cleanly
        const url = new URL(window.location.href);
        url.searchParams.delete('join');
        window.history.replaceState({}, '', url.toString());
      })
      .catch((err: unknown) => {
        if (!active) return;
        setJoinError(err instanceof Error ? err.message : 'Gagal bergabung ke grup undangan.');
        setPendingJoinCode(null);
      });
    return () => {
      active = false;
    };
  }, [user, pendingJoinCode]);

  if (!authReady) {
    return (
      <main className="screen loading-screen">
        <img src="./favicon.svg" alt="Everglow" className="loading-logo" />
        <p>Menyiapkan Everglow...</p>
      </main>
    );
  }

  if (!user) {
    return <LoginScreen pendingJoinCode={pendingJoinCode} />;
  }

  if (activeGroupCode) {
    return (
      <WorkspaceScreen
        groupCode={activeGroupCode}
        user={user}
        onBackToLobby={() => setActiveGroupCode(null)}
      />
    );
  }

  return (
    <>
      {joinError && (
        <div className="toast-banner" onClick={() => setJoinError(null)}>
          {joinError}
        </div>
      )}
      <LobbyScreen user={user} onOpenGroup={(code) => setActiveGroupCode(code)} />
    </>
  );
}
