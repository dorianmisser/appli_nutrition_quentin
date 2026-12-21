import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useStored } from '../hooks/useStored';
import { profileStore, sessionStore } from '../services/storage';
import { Icon } from './Icon';

interface Props {
  /** « bar » : barre du haut sur ordinateur ; « tab » : barre d'onglets en bas sur mobile (menu ouvert vers le haut). */
  variant: 'bar' | 'tab';
}

/** Menu du compte : voir son profil, se déconnecter. Sans session, un lien vers la création du profil. */
export function AccountMenu({ variant }: Props) {
  const signedIn = useStored(sessionStore.isSignedIn);
  const profile = useStored(profileStore.get);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const menuId = useId();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const active = pathname === '/profil';

  if (!signedIn) {
    return (
      <Link to="/connexion" className={`account account--${variant} account__signin${pathname === '/connexion' ? ' active' : ''}`}>
        {variant === 'tab' && <Icon name="profile" />}
        <span>{variant === 'tab' ? 'Connexion' : 'Se connecter'}</span>
      </Link>
    );
  }

  const name = profile?.firstName || 'Mon compte';

  const moveFocus = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const items = [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = event.key === 'ArrowDown' ? (index + 1) % items.length : (index - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  const signOut = async () => {
    setOpen(false);
    await sessionStore.logout().catch(() => undefined);
    navigate('/');
  };

  return (
    <div className={`account account--${variant}`} ref={root}>
      <button
        ref={button}
        type="button"
        className={`account__toggle${active ? ' active' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
      >
        {variant === 'tab' ? <Icon name="profile" /> : <span className="account__avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>}
        <span className="account__name">{variant === 'tab' ? 'Profil' : name}</span>
        {variant === 'bar' && <span className="account__chevron" aria-hidden="true" />}
      </button>
      {open && (
        <div className="account__menu" id={menuId} role="menu" aria-label="Mon compte" onKeyDown={moveFocus}>
          <Link role="menuitem" to="/profil" className="account__item" onClick={() => setOpen(false)}>
            Voir mon profil
          </Link>
          <button role="menuitem" type="button" className="account__item" onClick={signOut}>
            Se déconnecter
          </button>
        </div>
      )}
    </div>
  );
}
