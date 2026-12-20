import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useStored } from '../hooks/useStored';
import { sessionStore } from '../services/storage';

/** Réserve une page aux personnes connectées ; sinon propose de se reconnecter ou de créer un profil. */
export function RequireProfile({ children }: { children: ReactNode }) {
  const signedIn = useStored(sessionStore.isSignedIn);
  if (signedIn) return <>{children}</>;

  if (sessionStore.hasSavedProfile()) {
    const name = sessionStore.savedFirstName();
    return (
      <section className="empty">
        <h1>Vous êtes déconnecté</h1>
        <p>Reconnectez-vous pour retrouver votre profil, vos stratégies et votre historique.</p>
        <div className="actions">
          <button type="button" className="button button--primary" onClick={sessionStore.signIn}>
            {name ? `Me reconnecter en tant que ${name}` : 'Me reconnecter'}
          </button>
          <Link className="button" to="/profil">Utiliser un autre profil</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="empty">
      <h1>Commencez par votre profil</h1>
      <p>Votre poids, votre sudation et vos habitudes servent de base à chaque stratégie. Deux minutes suffisent.</p>
      <Link className="button button--primary" to="/profil">Créer mon profil</Link>
    </section>
  );
}
