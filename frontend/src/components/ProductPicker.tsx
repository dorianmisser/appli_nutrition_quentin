import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { CATALOGUE } from '../data/catalogue';
import { BRANDS, brandLabel, brandSlug } from '../data/brands';
import type { Product, ProductType } from '../domain/types';
import { fetchBrandProducts, fetchBrands, rememberProduct, resolveProducts, type BrandSummary } from '../services/products';

interface Props {
  brands: string[];
  productIds: string[];
  onBrandsChange: (brands: string[]) => void;
  onProductsChange: (ids: string[]) => void;
}

/** Ordre d'affichage des types dans la liste d'une marque. */
const TYPE_ORDER: ProductType[] = ['gel', 'drink', 'bar', 'chew', 'electrolyte', 'food', 'recovery'];
const TYPE_TITLES: Record<ProductType, string> = {
  gel: 'Gels',
  drink: 'Boissons',
  bar: 'Barres',
  chew: 'Gommes',
  electrolyte: 'Électrolytes',
  food: 'Autres aliments',
  recovery: 'Récupération',
};

function describe(p: Product): string {
  const parts = [`${p.carbsG} g de glucides`];
  if (p.sodiumMg > 0) parts.push(`${p.sodiumMg} mg de sodium`);
  if (p.caffeineMg > 0) parts.push(`${p.caffeineMg} mg de caféine`);
  return `${p.servingLabel} : ${parts.join(', ')}`;
}

function ProductCheckbox({ product, checked, onToggle }: { product: Product; checked: boolean; onToggle: () => void }) {
  return (
    <li>
      <label className={checked ? 'picker__result is-on' : 'picker__result'}>
        <input type="checkbox" checked={checked} onChange={onToggle} />
        <span className="picker__name">
          <strong>{product.name}</strong>
          <small>{describe(product)}</small>
        </span>
      </label>
    </li>
  );
}

function ProductGroups({ products, selected, onToggle }: { products: Product[]; selected: string[]; onToggle: (p: Product) => void }) {
  return (
    <>
      {TYPE_ORDER.map((type) => {
        const items = products.filter((p) => p.type === type);
        if (!items.length) return null;
        return (
          <div key={type} className="picker__group">
            <h4>{TYPE_TITLES[type]}</h4>
            <ul className="picker__results">
              {items.map((p) => (
                <ProductCheckbox key={p.id} product={p} checked={selected.includes(p.id)} onToggle={() => onToggle(p)} />
              ))}
            </ul>
          </div>
        );
      })}
    </>
  );
}

type BrandState = { status: 'loading' } | { status: 'ready'; products: Product[] } | { status: 'offline' };

/** Produits d'une marque choisie, chargés depuis la base à l'ouverture. */
function BrandPanel({ slug, label, selected, onToggle, onRemove }: {
  slug: string;
  label: string;
  selected: string[];
  onToggle: (p: Product) => void;
  onRemove: () => void;
}) {
  const [state, setState] = useState<BrandState>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    fetchBrandProducts(slug, controller.signal)
      .then((products) => setState(products ? { status: 'ready', products } : { status: 'offline' }))
      .catch(() => undefined);
    return () => controller.abort();
  }, [slug]);

  const chosen = state.status === 'ready' ? state.products.filter((p) => selected.includes(p.id)).length : 0;

  return (
    <section className="brand-panel" aria-label={`Produits ${label}`}>
      <header className="brand-panel__head">
        <h3>{label}</h3>
        <span className="muted">
          {state.status === 'ready' && `${state.products.length} produit${state.products.length > 1 ? 's' : ''}${chosen ? `, ${chosen} choisi${chosen > 1 ? 's' : ''}` : ''}`}
        </span>
        <button type="button" className="link-button" onClick={onRemove}>Retirer la marque</button>
      </header>
      {state.status === 'loading' && <p className="muted">Chargement des produits…</p>}
      {state.status === 'offline' && <p className="muted">La base produits ne répond pas : impossible d'afficher les produits {label} pour l'instant.</p>}
      {state.status === 'ready' && state.products.length === 0 && (
        <p className="muted">
          Aucun produit {label} dans la base pour l'instant. Votre marque est tout de même enregistrée ; ses produits
          apparaîtront ici une fois importés (commande <code>npm run import:marques</code>).
        </p>
      )}
      {state.status === 'ready' && state.products.length > 0 && <ProductGroups products={state.products} selected={selected} onToggle={onToggle} />}
    </section>
  );
}

/** Section du profil : choisir ses marques, puis les produits de chaque marque, et au besoin des produits génériques. */
export function ProductPicker({ brands, productIds, onBrandsChange, onProductsChange }: Props) {
  const [available, setAvailable] = useState<BrandSummary[] | null | 'loading'>('loading');
  const [otherBrand, setOtherBrand] = useState('');
  const selected = useMemo(() => resolveProducts(productIds), [productIds]);

  useEffect(() => {
    const controller = new AbortController();
    fetchBrands(controller.signal).then(setAvailable).catch(() => undefined);
    return () => controller.abort();
  }, []);

  // Marques de la base d'abord (avec leur nombre de produits) ; liste par défaut si la base est vide ou injoignable.
  const fromDb = Array.isArray(available) && available.length > 0;
  const options: { slug: string; label: string; count?: number }[] = fromDb
    ? (available as BrandSummary[])
    : BRANDS.map((b) => ({ slug: b.slug, label: b.label }));
  const extra: { slug: string; label: string; count?: number }[] = brands
    .filter((b) => !options.some((o) => o.slug === b))
    .map((slug) => ({ slug, label: brandLabel(slug) }));
  const labelOf = (slug: string) => options.find((o) => o.slug === slug)?.label ?? brandLabel(slug);

  const toggleBrand = (slug: string) =>
    onBrandsChange(brands.includes(slug) ? brands.filter((b) => b !== slug) : [...brands, slug]);

  const addOtherBrand = () => {
    const slug = brandSlug(otherBrand);
    if (slug && !brands.includes(slug)) onBrandsChange([...brands, slug]);
    setOtherBrand('');
  };

  const onOtherKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      addOtherBrand();
    }
  };

  const toggleProduct = (product: Product) => {
    rememberProduct(product);
    onProductsChange(productIds.includes(product.id) ? productIds.filter((id) => id !== product.id) : [...productIds, product.id]);
  };

  // Retirer une marque retire aussi ses produits choisis.
  const removeBrand = (slug: string) => {
    onBrandsChange(brands.filter((b) => b !== slug));
    onProductsChange(productIds.filter((id) => resolveProducts([id])[0]?.brandSlug !== slug));
  };

  const hasDrink = selected.some((p) => p.type === 'drink');
  const hasCarbs = selected.some((p) => ['gel', 'bar', 'chew', 'food'].includes(p.type));
  const genericChosen = selected.filter((p) => p.source === 'catalogue').length;

  return (
    <div className="picker">
      <fieldset className="segmented">
        <legend className="field__label">1. Choisissez vos marques</legend>
        {available === 'loading' ? (
          <p className="muted">Chargement des marques…</p>
        ) : (
          <>
            <div className="chips">
              {[...options, ...extra].map((b) => (
                <label key={b.slug} className="chip">
                  <input type="checkbox" checked={brands.includes(b.slug)} onChange={() => toggleBrand(b.slug)} />
                  <span>
                    {b.label}
                    {typeof b.count === 'number' && <small className="chip__count">{b.count}</small>}
                  </span>
                </label>
              ))}
            </div>
            {!fromDb && (
              <p className="form__hint">
                {available === null
                  ? 'La base produits ne répond pas : la liste des marques est celle par défaut.'
                  : 'La base produits est vide : importez les produits des marques avec npm run import:marques.'}
              </p>
            )}
          </>
        )}
        <div className="picker__other">
          <label className="field">
            <span className="visually-hidden">Autre marque</span>
            <input value={otherBrand} onChange={(e) => setOtherBrand(e.target.value)} onKeyDown={onOtherKey} placeholder="Une autre marque ?" />
          </label>
          <button type="button" className="button" onClick={addOtherBrand} disabled={!brandSlug(otherBrand)}>
            Ajouter
          </button>
        </div>
      </fieldset>

      <div className="picker__products">
        <div className="picker__head">
          <span className="field__label">2. Cochez les produits que vous emportez</span>
          <span className="muted">{selected.length} choisi{selected.length > 1 ? 's' : ''}</span>
        </div>

        {selected.length > 0 && (
          <ul className="picker__selected" aria-label="Produits choisis">
            {selected.map((p) => (
              <li key={p.id}>
                <span>
                  {p.name}
                  {p.brand && <small> {p.brand}</small>}
                </span>
                <button type="button" onClick={() => toggleProduct(p)} aria-label={`Retirer ${p.name}`}>×</button>
              </li>
            ))}
          </ul>
        )}
        {selected.length > 0 && (!hasDrink || !hasCarbs) && (
          <p className="form__hint">
            Ajoutez aussi {!hasDrink ? 'une boisson' : 'un gel, une barre ou des gommes'} pour que le plan couvre glucides et hydratation.
          </p>
        )}

        {brands.length === 0 ? (
          <p className="muted">Choisissez au moins une marque pour voir ses produits, ou piochez dans les produits génériques.</p>
        ) : (
          brands.map((slug) => (
            <BrandPanel
              key={slug}
              slug={slug}
              label={labelOf(slug)}
              selected={productIds}
              onToggle={toggleProduct}
              onRemove={() => removeBrand(slug)}
            />
          ))
        )}

        <details className="brand-panel brand-panel--generic" open={brands.length === 0 || genericChosen > 0}>
          <summary>
            <h3>Produits génériques</h3>
            <span className="muted">sans marque{genericChosen ? `, ${genericChosen} choisi${genericChosen > 1 ? 's' : ''}` : ''}</span>
          </summary>
          <ProductGroups products={CATALOGUE.filter((p) => p.type !== 'recovery')} selected={productIds} onToggle={toggleProduct} />
        </details>
      </div>
    </div>
  );
}
