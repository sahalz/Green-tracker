import { useEffect, useState, type FormEvent } from 'react';
import { onIdTokenChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import App from '../../App';
import { auth } from '../firebase';
import { configureWebWorkspace } from '../storage';
import type { Language } from './crops';
import CropOverview from './CropOverview';

export default function Workspace({ language }: { language: Language }) {
  const [farm, setFarm] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<'access' | 'signin' | 'signout' | null>(null);
  const t = (en: string, ml: string) => language === 'ml' ? ml : en;

  useEffect(() => {
    let revision = 0;
    const unsubscribe = onIdTokenChanged(auth, async user => {
      const current = ++revision;
      try {
        const token = user && !user.isAnonymous ? await user.getIdTokenResult() : null;
        if (current !== revision) return;
        const code = token?.claims.farmCode;
        if (user && typeof code === 'string' && /^[a-z0-9_-]{1,64}$/.test(code)) {
          configureWebWorkspace(user.uid, code);
          setFarm(code);
          setError(null);
        } else {
          setFarm(null);
          if (user && !user.isAnonymous) setError('access');
        }
      } catch {
        if (current !== revision) return;
        setFarm(null);
        setError('access');
      } finally {
        if (current === revision) setReady(true);
      }
    });
    return () => { revision++; unsubscribe(); };
  }, []);

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword('');
    } catch {
      setError('signin');
    } finally {
      setBusy(false);
    }
  }

  if (farm) {
    return (
      <main className="farm-workspace">
        <div className="farm-session">
          {error === 'signout' && <span role="alert">{t('Could not sign out. Try again.', 'പുറത്തുകടക്കാനായില്ല. വീണ്ടും ശ്രമിക്കുക.')}</span>}
          <button type="button" onClick={() => { void signOut(auth).catch(() => setError('signout')); }}>{t('Sign out', 'പുറത്തുകടക്കുക')}</button>
        </div>
        <div><App key={farm} websiteLanguage={language} renderCropOverview={(crops, logs, sprays) =>
          <CropOverview crops={crops} logs={logs} sprays={sprays} language={language} />
        } /></div>
      </main>
    );
  }

  return (
    <main className="farm-wrap farm-section farm-signin">
      <h1>{t('Farm dashboard', 'ഫാം ഡാഷ്ബോർഡ്')}</h1>
      <p>{t('Sign in with your farm team account to manage crop records.', 'വിള രേഖകൾ കൈകാര്യം ചെയ്യാൻ ഫാം അക്കൗണ്ടിൽ പ്രവേശിക്കുക.')}</p>
      {ready && <form onSubmit={handleSignIn}>
        <label>{t('Email', 'ഇമെയിൽ')}<input autoComplete="username" type="email" required value={email} onChange={event => setEmail(event.target.value)} /></label>
        <label>{t('Password', 'പാസ്‌വേഡ്')}<input autoComplete="current-password" type="password" required value={password} onChange={event => setPassword(event.target.value)} /></label>
        <button className="farm-button" type="submit" disabled={busy}>{busy ? t('Signing in…', 'പ്രവേശിക്കുന്നു…') : t('Sign in', 'പ്രവേശിക്കുക')}</button>
      </form>}
      {error === 'access' && <p role="alert">{t('This account needs access from your farm administrator.', 'ഈ അക്കൗണ്ടിന് ഫാം അഡ്മിനിസ്ട്രേറ്ററുടെ അനുമതി ആവശ്യമാണ്.')}</p>}
      {error === 'signin' && <p role="alert">{t('Sign-in failed. Check your details and try again.', 'പ്രവേശിക്കാനായില്ല. വിവരങ്ങൾ പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.')}</p>}
    </main>
  );
}
