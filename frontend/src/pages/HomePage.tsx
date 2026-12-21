import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FuelStrip } from '../components/FuelStrip';
import { DEFAULT_PROFILE, DEFAULT_SESSION, samplePlan } from '../data/sample';
import { formatDuration, sportLabels } from '../domain/labels';
import { computeTargets } from '../domain/nutrition';
import type { Intensity, SportFamily } from '../domain/types';
import { useStored } from '../hooks/useStored';
import { sessionStore } from '../services/storage';

/** Une séance type par famille de sport, pour montrer que les besoins changent avec l'activité. */
const SPORT_CASES: Record<SportFamily, { example: string; durationMin: number; intensity: Intensity; focus: string }> = {
  endurance: {
    example: 'Un trail de 3 h',
    durationMin: 180,
    intensity: 'medium',
    focus: 'Les réserves de glucides s\'épuisent : il faut manger tôt et régulièrement, boire et compenser le sel perdu.',
  },
  team: {
    example: 'Un match de 90 min',
    durationMin: 90,
    intensity: 'high',
    focus: 'Des efforts courts et répétés : arriver chargé en glucides, profiter des pauses pour boire et se ravitailler.',
  },
  strength: {
    example: 'Une séance de musculation de 75 min',
    durationMin: 75,
    intensity: 'medium',
    focus: 'Peu de besoins pendant l\'effort : tout se joue avant, et surtout après, avec les protéines de récupération.',
  },
  precision: {
    example: 'Un match de tennis de 2 h 30',
    durationMin: 150,
    intensity: 'medium',
    focus: 'Garder la lucidité jusqu\'au bout : de petits apports réguliers pour éviter le coup de mou en fin de match.',
  },
};

const SPORTS = Object.keys(SPORT_CASES) as SportFamily[];

export function HomePage() {
  const signedIn = useStored(sessionStore.isSignedIn);
  const [sport, setSport] = useState<SportFamily>('endurance');
  const start = signedIn ? '/plan' : '/inscription';
  const sportCase = SPORT_CASES[sport];
  const needs = computeTargets(DEFAULT_PROFILE, {
    ...DEFAULT_SESSION,
    sport,
    durationMin: sportCase.durationMin,
    intensity: sportCase.intensity,
  }).targets;

  return (
    <div className="landing">
      <section className="hero">
        <h1 className="hero__title">Une stratégie de nutrition taillée pour votre effort.</h1>
        <p className="hero__lead">
          Ce que vous mangez et buvez avant, pendant et après l'effort pèse autant que l'entraînement. CH'TRI COACHING
          traduit votre profil et votre activité en un plan précis : quoi prendre, combien, et à quel moment.
        </p>
        <div className="actions">
          <Link className="button button--primary" to={start}>Construire ma stratégie</Link>
          <a className="button" href="#comment">Voir comment ça marche</a>
        </div>
      </section>

      <figure className="hero__visual">
        <FuelStrip durationMin={samplePlan.inputs.durationMin} intakes={samplePlan.intakes} label="Exemple de plan pour un triathlon M" />
        <figcaption>
          Exemple de plan pour un triathlon distance olympique de {formatDuration(samplePlan.inputs.durationMin)} : chaque repère est une prise, minutée.
        </figcaption>
      </figure>

      <section className="why" aria-labelledby="pourquoi">
        <h2 id="pourquoi">Bien s'entraîner ne suffit pas</h2>
        <p className="section-lead">
          Beaucoup d'athlètes perdent le bénéfice de leur préparation le jour J, pour des raisons qui se préviennent.
        </p>
        <div className="why__grid">
          <article>
            <h3>La fringale</h3>
            <p>Après une heure et demie d'effort soutenu, les réserves de glucides des muscles s'épuisent. Sans apport, l'allure s'effondre.</p>
          </article>
          <article>
            <h3>La déshydratation</h3>
            <p>Perdre plus de 2 % de son poids en sueur suffit à dégrader la performance, surtout par temps chaud.</p>
          </article>
          <article>
            <h3>Le ventre qui coince</h3>
            <p>Trop de sucre d'un coup, un produit jamais testé, un repas trop proche du départ : l'estomac lâche avant les jambes.</p>
          </article>
        </div>
      </section>

      <section className="activity" aria-labelledby="activite">
        <h2 id="activite">Vos besoins dépendent de votre activité</h2>
        <p className="section-lead">
          Il n'existe pas de recette universelle. Choisissez un sport pour voir comment la stratégie change, ici pour un
          athlète de 70 kg.
        </p>
        <div className="activity__tabs" role="tablist" aria-label="Sport">
          {SPORTS.map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              id={`onglet-${s}`}
              aria-selected={sport === s}
              aria-controls="panneau-sport"
              className={sport === s ? 'activity__tab is-on' : 'activity__tab'}
              onClick={() => setSport(s)}
            >
              {sportLabels[s]}
            </button>
          ))}
        </div>
        <div className="activity__panel" role="tabpanel" id="panneau-sport" aria-labelledby={`onglet-${sport}`}>
          <div className="activity__text">
            <h3>{sportCase.example}</h3>
            <p>{sportCase.focus}</p>
          </div>
          <dl className="activity__needs">
            <div><dt>Glucides</dt><dd>{needs.carbsPerHourG}<small> g/h</small></dd></div>
            <div><dt>Boisson</dt><dd>{needs.fluidPerHourMl}<small> ml/h</small></dd></div>
            <div><dt>Sodium</dt><dd>{needs.sodiumPerHourMg}<small> mg/h</small></dd></div>
          </dl>
        </div>
      </section>

      <section className="deliverable" aria-labelledby="contenu-plan">
        <h2 id="contenu-plan">Ce que contient votre stratégie</h2>
        <div className="deliverable__grid">
          <article>
            <h3>Avant</h3>
            <p>Le repas d'avant-course, l'hydratation des heures qui précèdent et, pour une compétition longue, la charge en glucides des jours d'avant.</p>
          </article>
          <article>
            <h3>Pendant</h3>
            <p>Chaque prise minutée, avec vos propres produits : gels, barres, boisson, sel, caféine en fin d'effort si vous la tolérez.</p>
          </article>
          <article>
            <h3>Après</h3>
            <p>Les protéines et les glucides pour récupérer, ce qu'il faut reboire, et vos repères quotidiens selon votre volume d'entraînement.</p>
          </article>
        </div>
        <p className="deliverable__more">
          Le jour J, un chrono vous rappelle chaque prise et des jauges passent à l'orange dès que vous prenez du retard.
        </p>
      </section>

      <section className="how" id="comment" aria-labelledby="etapes">
        <h2 id="etapes">Comment ça marche</h2>
        <ol className="how__steps">
          <li>
            <h3>Créez votre profil</h3>
            <p>Poids, sudation, habitude de manger en bougeant, goûts et produits préférés.</p>
          </li>
          <li>
            <h3>Décrivez votre activité</h3>
            <p>Sport, durée, intensité, météo, objectif : entraînement, compétition ou récupération.</p>
          </li>
          <li>
            <h3>Suivez votre stratégie</h3>
            <p>Imprimez-la ou lancez le chrono, et retrouvez chaque plan dans votre historique.</p>
          </li>
        </ol>
      </section>

      <section className="basis" aria-labelledby="fondements">
        <h2 id="fondements">Sur quoi reposent les calculs</h2>
        <p>
          Les repères suivent les recommandations publiées en nutrition du sport (positions conjointes de l'American College
          of Sports Medicine et des diététiciens nord-américains, travaux sur l'apport en glucides à l'effort). Ils
          restent indicatifs et ne remplacent pas un suivi par un médecin ou un diététicien du sport.
        </p>
      </section>

      <section className="closing">
        <h2>Votre prochaine course mérite un plan.</h2>
        <Link className="button button--primary button--light" to={start}>Construire ma stratégie</Link>
      </section>
    </div>
  );
}
