import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { BRANDS, brandLabel, brandSlug } from '../data/brands';
import { productTypeLabels } from '../domain/labels';
import type { Product, ProductType } from '../domain/types';
import { rememberProduct, resolveProducts, searchProducts } from '../services/products';

interface Props {
  brands: string[];
  productIds: string[];
  onBrandsChange: (brands: string[]) => void;
  onProductsChange: (ids: string[]) => void;
}

const TYPES: ProductType[] = ['drink', 'gel', 'bar', 'chew', 'food', 'electrolyte', 'recovery'];
const SHOWN = 12;

/** Section du profil : marques et produits que l'athlète consomme pendant l'effort. */
export function ProductPicker({ brands, productIds, onBrandsChange, onProductsChange }: Props) {
  const [otherBrand, setOtherBrand] = useState('');
  const [query, setQuery] = useState('');
  const [type, setType] = useState<ProductType | ''>('');
  const [onlyMyBrands, setOnlyMyBrands] = useState(true);
  const [results, setResults] = useState<Product[]>([]);
  const [apiAvailable, setApiAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);

  const selected = useMemo(() => resolveProducts(productIds), [productIds]);
  const brandFilter = onlyMyBrands ? brands : [];
  const customBrands = brands.filter((b) => !BRANDS.some((known) => known.slug === b));

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setShowAll(false);
    const timer = window.setTimeout(() => {
      searchProducts(query, type || undefined, controller.signal, brandFilter)
        .then((r) => {
          setResults(r.products);
          setApiAvailable(r.apiAvailable);
          setLoading(false);
        })
        .catch(() => undefined);
    }, 250);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
    // brandFilter est recalculé à chaque rendu : on dépend de son contenu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, type, brandFilter.join(',')]);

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

  const hasDrink = selected.some((p) => p.type === 'drink');
  const hasCarbs = selected.some((p) => ['gel', 'bar', 'chew', 'food'].includes(p.type));
  const visible = showAll ? results : results.slice(0, SHOWN);

  return (
    <div className="picker">
      <fieldset className="segmented">
        <legend className="field__label">Les marques que vous utilisez</legend>
        <div className="chips">
          {[...BRANDS.map((b) => b.slug), ...customBrands].map((slug) => (
            <label key={slug} className="chip">
              <input type="checkbox" checked={brands.includes(slug)} onChange={() => toggleBrand(slug)} />
              <span>{brandLabel(slug)}</span>
            </label>
          ))}
        </div>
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
          <span className="field__label">Les produits que vous emportez</span>
          <span className="muted">{selected.length} choisi{selected.length > 1 ? 's' : ''}</span>
        </div>

        {selected.length > 0 ? (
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
        ) : (
          <p className="muted">Aucun produit choisi : vos plans utiliseront des produits génériques.</p>
        )}
        {selected.length > 0 && (!hasDrink || !hasCarbs) && (
          <p className="form__hint">
            Ajoutez aussi {!hasDrink ? 'une boisson' : 'un gel, une barre ou un aliment'} pour que le plan couvre glucides et hydratation.
          </p>
        )}

        <div className="picker__search">
          <label className="field field--search">
            <span className="visually-hidden">Rechercher un produit</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher : gel, boisson, barre…" />
          </label>
          <div className="chips" role="group" aria-label="Filtrer par type">
            <button type="button" className={type === '' ? 'chip-button is-on' : 'chip-button'} onClick={() => setType('')}>Tous</button>
            {TYPES.map((t) => (
              <button key={t} type="button" className={type === t ? 'chip-button is-on' : 'chip-button'} onClick={() => setType(t)}>
                {productTypeLabels[t]}
              </button>
            ))}
          </div>
          {brands.length > 0 && (
            <label className="toggle toggle--inline">
              <input type="checkbox" checked={onlyMyBrands} onChange={(e) => setOnlyMyBrands(e.target.checked)} />
              <span>Seulement mes marques</span>
            </label>
          )}
        </div>

        {!apiAvailable && (
          <p className="notice">
            {brandFilter.length
              ? 'La base produits ne répond pas : impossible d\'afficher les produits de vos marques pour l\'instant. Décochez « Seulement mes marques » pour choisir parmi les produits génériques.'
              : 'La base produits ne répond pas : seuls les produits génériques sont proposés.'}
          </p>
        )}

        {loading && results.length === 0 ? (
          <p className="muted">Chargement des produits…</p>
        ) : results.length === 0 ? (
          apiAvailable && <p className="muted">Aucun produit trouvé{query ? ` pour « ${query} »` : ''}{brandFilter.length ? ' dans vos marques' : ''}.</p>
        ) : (
          <ul className="picker__results">
            {visible.map((p) => {
              const checked = productIds.includes(p.id);
              return (
                <li key={p.id}>
                  <label className={checked ? 'picker__result is-on' : 'picker__result'}>
                    <input type="checkbox" checked={checked} onChange={() => toggleProduct(p)} />
                    <span className="picker__name">
                      <strong>{p.name}</strong>
                      <small>
                        {productTypeLabels[p.type]}
                        {p.brand ? `, ${p.brand}` : ', générique'}, {p.servingLabel}
                      </small>
                    </span>
                    <span className="picker__facts">
                      {p.carbsG} g glucides{p.caffeineMg > 0 ? `, ${p.caffeineMg} mg caféine` : ''}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        {results.length > SHOWN && !showAll && (
          <button type="button" className="link-button" onClick={() => setShowAll(true)}>
            Voir les {results.length - SHOWN} autres produits
          </button>
        )}
      </div>
    </div>
  );
}
