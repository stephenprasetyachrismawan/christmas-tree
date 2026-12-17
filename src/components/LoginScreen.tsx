import React, { useState } from 'react';
import { Sparkles, Users, TreePine, AlertCircle } from 'lucide-react';
import { isCloudConfigured } from '../services/supabase';
import { isFirebaseConfigured } from '../services/firebase';
import { signInDemo, signInWithGoogle } from '../services/store';
import { isInAppBrowser } from '../utils/image';

interface LoginScreenProps {
  pendingJoinCode?: string | null;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ pendingJoinCode }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoName, setDemoName] = useState('');
  const inApp = isInAppBrowser();

  const handleGoogleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Gagal masuk dengan Google. Silakan coba lagi.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (e: React.FormEvent) => {
    e.preventDefault();
    signInDemo(demoName || 'Anda');
    if (isCloudConfigured) window.location.reload();
  };

  return (
    <main className="screen login-screen">
      <div className="login-card">
        <div className="login-brand">
          <img src="./logo.jpg" alt="Everglow Logo" className="login-logo-img" />
          <h1 className="sr-only">Everglow — Hias Pohon Natal 3D Bersama</h1>
          <p className="login-tagline">
            Hias pohon Natal 3D bersama pasangan, teman, atau keluarga — hingga 4 orang dalam satu
            grup.
          </p>
        </div>

        {pendingJoinCode && (
          <div className="info-banner">
            <Sparkles size={16} />
            <span>
              Anda diundang ke grup <strong>{pendingJoinCode}</strong>. Masuk dulu untuk bergabung!
            </span>
          </div>
        )}

        {inApp && (isFirebaseConfigured || isCloudConfigured) && (
          <div className="warn-banner">
            <AlertCircle size={16} />
            <span>
              Terdeteksi browser dalam aplikasi (WA/IG). Jika login Google terblokir, buka link ini
              di <strong>Chrome</strong> atau <strong>Safari</strong>.
            </span>
          </div>
        )}

        <div className="login-highlights">
          <div className="highlight-item">
            <TreePine size={18} />
            <span>5 Tema Pohon 3D Detail</span>
          </div>
          <div className="highlight-item">
            <Users size={18} />
            <span>Grup Persisten Maks. 4 Orang</span>
          </div>
        </div>

        {isFirebaseConfigured || isCloudConfigured ? (
          <button
            id="btn-google-signin"
            type="button"
            className="btn-primary btn-google"
            onClick={handleGoogleLogin}
            disabled={loading}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 5.04c1.94 0 3.68.67 5.05 1.98l3.77-3.77C18.54 1.14 15.54 0 12 0 7.31 0 3.25 2.69 1.27 6.61l4.39 3.41C6.7 6.95 9.13 5.04 12 5.04z"
              />
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.71 2.88c2.17-2 3.71-4.95 3.71-8.7z"
              />
              <path
                fill="#FBBC05"
                d="M5.66 14.02A7.18 7.18 0 0 1 5.28 12c0-.7.13-1.38.38-2.02L1.27 6.57A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4.39-3.37z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.71-2.88c-1.07.72-2.44 1.15-4.23 1.15-2.87 0-5.3-1.91-6.34-4.58l-4.39 3.37C3.25 21.31 7.31 24 12 24z"
              />
            </svg>
            <span>{loading ? 'Menghubungkan...' : 'Masuk dengan Gmail'}</span>
          </button>
        ) : (
          <form className="demo-login-form" onSubmit={handleDemoLogin}>
            <div className="demo-badge">Mode bermain lokal</div>
            <label htmlFor="input-demo-name" className="field-label">
              Nama Panggilan Anda
            </label>
            <input
              id="input-demo-name"
              type="text"
              className="text-input"
              placeholder="Misal: Stephen"
              value={demoName}
              onChange={(e) => setDemoName(e.target.value)}
              maxLength={24}
            />
            <button id="btn-demo-signin" type="submit" className="btn-primary">
              Mulai Bermain Sekarang
            </button>
            <p className="demo-hint">
              Permainan lokal tersimpan di browser ini dan belum tersinkronisasi ke perangkat lain.
            </p>
          </form>
        )}

        {(isFirebaseConfigured || isCloudConfigured) && (
          <form className="demo-login-form" onSubmit={handleDemoLogin}>
            <label htmlFor="input-local-name" className="field-label">Atau bermain lokal di perangkat ini</label>
            <input id="input-local-name" className="text-input" placeholder="Nama panggilan" value={demoName} onChange={e => setDemoName(e.target.value)} maxLength={24} />
            <button type="submit" className="btn-secondary">Main lokal</button>
            <p className="demo-hint">Permainan lokal tidak tersinkronisasi antarperangkat.</p>
          </form>
        )}
        {error && <p className="error-text" role="alert">{error}</p>}
      </div>
    </main>
  );
};
