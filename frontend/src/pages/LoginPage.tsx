import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useStored } from '../hooks/useStored';
import { ApiError } from '../services/api';
import { sessionStore } from '../services/storage';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const signedIn = useStored(sessionStore.isSignedIn);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  // Page demandée avant d'être renvoyé ici, pour y revenir après la connexion.
  const from = (location.state as { from?: string } | null)?.from ?? '/plan';

  if (signedIn) return <Navigate to={from} replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Indiquez votre adresse e-mail et votre mot de passe.');
      return;
    }
    setError('');
    setSending(true);
    try {
      await sessionStore.login(identifier.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'La connexion a échoué. Réessayez.');
      setSending(false);
    }
  };

  return (
    <section className="page page--auth">
      <header className="page__head">
        <h1>Se connecter</h1>
        <p>Retrouvez votre profil, vos stratégies et votre historique.</p>
      </header>
      <form className="form" onSubmit={submit} noValidate>
        <label className="field">
          <span className="field__label">Adresse e-mail</span>
          <input type="email" autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
        </label>
        <label className="field">
          <span className="field__label">Mot de passe</span>
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="notice notice--alert" role="alert">{error}</p>}
        <button className="button button--primary button--wide" type="submit" disabled={sending}>
          {sending ? 'Connexion…' : 'Se connecter'}
        </button>
        <p className="muted">
          Pas encore de compte ? <Link to="/inscription">Créer mon compte</Link>
        </p>
      </form>
    </section>
  );
}
