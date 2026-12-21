import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ProductPicker } from '../components/ProductPicker';
import { Chips, Segmented } from '../components/Segmented';
import { DEFAULT_PROFILE } from '../data/sample';
import { caffeineLabels, gutLabels, sexLabels, sweatLabels, tasteLabels } from '../domain/labels';
import type { AthleteProfile, CaffeinePreference, GutTraining, Sex, SweatRate, Taste } from '../domain/types';
import { useStored } from '../hooks/useStored';
import { ApiError } from '../services/api';
import { profileStore, sessionStore } from '../services/storage';

const NEW_PROFILE: AthleteProfile = { ...DEFAULT_PROFILE, favoriteProductIds: [], favoriteBrands: [] };

const toNumber = (value: string) => (value.trim() === '' ? undefined : Number(value.replace(',', '.')));

/**
 * « create » : formulaire de création de compte (identifiants + profil), page /inscription.
 * « edit » : modification du profil de l'athlète connecté, page /profil.
 */
export function ProfilePage({ mode }: { mode: 'create' | 'edit' }) {
  const navigate = useNavigate();
  const signedIn = useStored(sessionStore.isSignedIn);
  // Un nouveau profil part sans produit : c'est l'athlète qui choisit les siens.
  const [profile, setProfile] = useState<AthleteProfile>(() => (mode === 'edit' ? profileStore.get() : null) ?? NEW_PROFILE);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saved, setSaved] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const set = <K extends keyof AthleteProfile>(key: K, value: AthleteProfile[K]) => {
    setSaved(false);
    setProfile((p) => ({ ...p, [key]: value }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!profile.weightKg || profile.weightKg < 35 || profile.weightKg > 200) {
      setError('Indiquez un poids entre 35 et 200 kg : tous les calculs en dépendent.');
      return;
    }
    if (profile.measuredSweatLossLh !== undefined && (profile.measuredSweatLossLh < 0.2 || profile.measuredSweatLossLh > 3)) {
      setError('La perte sudorale mesurée doit être comprise entre 0,2 et 3 litres par heure.');
      return;
    }
    if (mode === 'create') {
      if (!/^\S+@\S+\.\S+$/.test(identifier.trim())) {
        setError('Indiquez une adresse e-mail valide : elle vous servira d\'identifiant.');
        return;
      }
      if (password.length < 8) {
        setError('Choisissez un mot de passe d\'au moins 8 caractères.');
        return;
      }
      if (password !== confirm) {
        setError('Les deux mots de passe ne sont pas identiques.');
        return;
      }
    }
    setError('');
    setSending(true);
    try {
      if (mode === 'create') {
        // La redirection vers /plan suit le passage à l'état connecté (voir plus bas).
        await sessionStore.register(identifier.trim(), password, profile);
      } else {
        await profileStore.save(profile);
        setSaved(true);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'L\'enregistrement a échoué. Réessayez.');
    } finally {
      setSending(false);
    }
  };

  const deleteAccount = async () => {
    if (!window.confirm('Supprimer définitivement votre compte, votre profil, vos stratégies et votre historique ? Cette action est irréversible.')) return;
    try {
      await sessionStore.deleteAccount();
      navigate('/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'La suppression a échoué. Réessayez.');
    }
  };

  // Connecté (inscription qui vient d'aboutir, ou compte existant) : direction la création de stratégie.
  if (mode === 'create' && signedIn) return <Navigate to="/plan" replace />;

  return (
    <section className="page page--narrow">
      <header className="page__head">
        <h1>{mode === 'create' ? 'Créer mon compte' : 'Votre profil'}</h1>
        <p>
          {mode === 'create'
            ? <>Votre profil sert de base à chacune de vos stratégies. Déjà inscrit ? <Link to="/connexion">Se connecter</Link></>
            : <>Connecté avec {sessionStore.identifier()}. Votre profil sert de base à chacune de vos stratégies.</>}
        </p>
      </header>

      <form className="form" onSubmit={submit} noValidate>
        {mode === 'create' && (
          <div className="form__group">
            <h2>Vos identifiants</h2>
            <label className="field">
              <span className="field__label">Adresse e-mail</span>
              <input type="email" autoComplete="email" required value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="camille@exemple.fr" />
            </label>
            <div className="grid grid--2">
              <label className="field">
                <span className="field__label">Mot de passe</span>
                <input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
                <small className="field__help">8 caractères minimum.</small>
              </label>
              <label className="field">
                <span className="field__label">Confirmer le mot de passe</span>
                <input type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </label>
            </div>
          </div>
        )}

        <div className="form__group">
          <h2>Vous</h2>
          <div className="grid grid--2">
            <label className="field">
              <span className="field__label">Prénom</span>
              <input value={profile.firstName} onChange={(e) => set('firstName', e.target.value)} autoComplete="given-name" placeholder="Camille" />
            </label>
            <label className="field">
              <span className="field__label">Poids (kg)</span>
              <input type="number" inputMode="decimal" min={35} max={200} required value={profile.weightKg || ''} onChange={(e) => set('weightKg', Number(e.target.value))} />
            </label>
            <label className="field">
              <span className="field__label">Taille (cm) <em>facultatif</em></span>
              <input type="number" inputMode="numeric" min={120} max={230} value={profile.heightCm ?? ''} onChange={(e) => set('heightCm', toNumber(e.target.value))} />
            </label>
            <label className="field">
              <span className="field__label">Âge <em>facultatif</em></span>
              <input type="number" inputMode="numeric" min={12} max={100} value={profile.age ?? ''} onChange={(e) => set('age', toNumber(e.target.value))} />
            </label>
            <label className="field">
              <span className="field__label">Sexe <em>facultatif</em></span>
              <select value={profile.sex ?? ''} onChange={(e) => set('sex', (e.target.value || undefined) as Sex | undefined)}>
                <option value="">Non précisé</option>
                {(Object.keys(sexLabels) as Sex[]).map((s) => <option key={s} value={s}>{sexLabels[s]}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field__label">Entraînement par semaine (h) <em>facultatif</em></span>
              <input type="number" inputMode="decimal" min={0} max={40} value={profile.weeklyTrainingHours ?? ''} onChange={(e) => set('weeklyTrainingHours', toNumber(e.target.value))} />
            </label>
          </div>
          <p className="form__hint">Taille, âge et sexe permettent d'estimer votre dépense journalière ; le volume d'entraînement règle vos glucides quotidiens.</p>
        </div>

        <div className="form__group">
          <h2>Pendant l'effort</h2>
          <Segmented<SweatRate>
            legend="Votre sudation"
            name="sweat"
            value={profile.sweatRate}
            onChange={(v) => set('sweatRate', v)}
            options={(Object.keys(sweatLabels) as SweatRate[]).map((v) => ({ value: v, label: sweatLabels[v] }))}
          />
          <label className="field">
            <span className="field__label">Perte mesurée (litres par heure) <em>facultatif</em></span>
            <input type="number" inputMode="decimal" step="0.1" min={0.2} max={3} value={profile.measuredSweatLossLh ?? ''} onChange={(e) => set('measuredSweatLossLh', toNumber(e.target.value))} />
            <small className="field__help">Pesez-vous nu avant et après une heure d'effort, ajoutez ce que vous avez bu : 1 kg perdu = 1 litre.</small>
          </label>
          <Segmented<GutTraining>
            legend="Manger en bougeant"
            name="gut"
            value={profile.gutTraining}
            onChange={(v) => set('gutTraining', v)}
            options={(Object.keys(gutLabels) as GutTraining[]).map((v) => ({ value: v, label: gutLabels[v] }))}
          />
          <Segmented<CaffeinePreference>
            legend="Caféine"
            name="caffeine"
            value={profile.caffeine}
            onChange={(v) => set('caffeine', v)}
            options={(Object.keys(caffeineLabels) as CaffeinePreference[]).map((v) => ({ value: v, label: caffeineLabels[v], hint: v === 'none' ? undefined : v === 'low' ? '2 mg/kg' : '3 mg/kg' }))}
          />
          <Chips<Taste>
            legend="Goûts préférés"
            values={profile.tastes}
            onChange={(v) => set('tastes', v)}
            options={(Object.keys(tasteLabels) as Taste[]).map((v) => ({ value: v, label: tasteLabels[v] }))}
          />
        </div>

        <div className="form__group">
          <h2>Vos produits d'effort</h2>
          <p className="form__hint">
            Vos stratégies sont construites avec les produits que vous choisissez ici. Vous pourrez les modifier à tout moment
            depuis la page Produits.
          </p>
          <ProductPicker
            brands={profile.favoriteBrands ?? []}
            productIds={profile.favoriteProductIds}
            onBrandsChange={(v) => set('favoriteBrands', v)}
            onProductsChange={(v) => set('favoriteProductIds', v)}
          />
        </div>

        {error && <p className="notice notice--alert" role="alert">{error}</p>}
        <div className="actions">
          <button className="button button--primary" type="submit" disabled={sending}>
            {sending ? 'Enregistrement…' : mode === 'create' ? 'Créer mon compte' : 'Enregistrer le profil'}
          </button>
          {saved && (
            <p className="saved" role="status">
              Profil enregistré. <Link to="/plan">Créer une stratégie</Link>
            </p>
          )}
        </div>
      </form>

      {mode === 'edit' && (
        <section className="danger" aria-labelledby="supprimer">
          <h2 id="supprimer">Supprimer mon compte</h2>
          <p>Votre compte, votre profil, vos stratégies et votre historique seront effacés définitivement.</p>
          <button type="button" className="button button--danger" onClick={deleteAccount}>Supprimer mon compte</button>
        </section>
      )}
    </section>
  );
}
