import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useStored } from '../hooks/useStored';
import { sessionStore } from '../services/storage';

/** Réserve une page aux athlètes connectés. */
export function RequireProfile({ children }: { children: ReactNode }) {
  const status = useStored(sessionStore.status);
  const { pathname } = useLocation();

  if (status === 'signedIn') return <>{children}</>;
  if (status === 'loading') return <p className="loading" role="status">Chargement…</p>;

  if (status === 'offline') {
    return (
      <section className="empty">
        <h1>Le serveur ne répond pas</h1>
        <p>Vos données sont enregistrées sur le serveur de l'application. Vérifiez que l'API est lancée, puis réessayez.</p>
        <button type="button" className="button button--primary" onClick={() => void sessionStore.load()}>Réessayer</button>
      </section>
    );
  }

  return (
    <section className="empty">
      <h1>Connectez-vous pour continuer</h1>
      <p>Vos stratégies, vos produits et votre historique sont liés à votre compte.</p>
      <div className="actions">
        <Link className="button button--primary" to="/connexion" state={{ from: pathname }}>Se connecter</Link>
        <Link className="button" to="/inscription">Créer mon compte</Link>
      </div>
    </section>
  );
}
