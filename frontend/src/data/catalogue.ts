import type { Product } from '../domain/types';

/**
 * Catalogue générique de secours, utilisé quand l'API produits (Open Food Facts importé dans MongoDB)
 * n'est pas joignable, et pour les produits que la base OFF décrit mal (eau, sel, aliments simples).
 * Valeurs indicatives par portion, à remplacer par les fiches produits réelles.
 */
export const WATER_ID = 'cat-eau';

export const CATALOGUE: Product[] = [
  { id: WATER_ID, name: 'Eau', type: 'drink', servingLabel: '1 bidon (500 ml)', carbsG: 0, sodiumMg: 0, caffeineMg: 0, fluidMl: 500, proteinG: 0, tastes: ['neutral'], source: 'catalogue' },
  { id: 'cat-boisson-effort', name: 'Boisson de l\'effort', type: 'drink', servingLabel: '1 bidon (500 ml)', carbsG: 30, sodiumMg: 250, caffeineMg: 0, fluidMl: 500, proteinG: 0, tastes: ['sweet'], source: 'catalogue' },
  { id: 'cat-boisson-haute', name: 'Boisson glucides haut dosage', type: 'drink', servingLabel: '1 bidon (500 ml)', carbsG: 45, sodiumMg: 300, caffeineMg: 0, fluidMl: 500, proteinG: 0, tastes: ['sweet'], source: 'catalogue' },
  { id: 'cat-pastille', name: 'Pastille électrolytes', type: 'drink', servingLabel: '1 pastille dans 500 ml', carbsG: 2, sodiumMg: 350, caffeineMg: 0, fluidMl: 500, proteinG: 0, tastes: ['neutral'], source: 'catalogue' },
  { id: 'cat-bouillon', name: 'Bouillon salé', type: 'drink', servingLabel: '1 gobelet (250 ml)', carbsG: 2, sodiumMg: 600, caffeineMg: 0, fluidMl: 250, proteinG: 1, tastes: ['salty'], source: 'catalogue' },
  { id: 'cat-gel', name: 'Gel énergétique', type: 'gel', servingLabel: '1 gel (40 g)', carbsG: 25, sodiumMg: 50, caffeineMg: 0, fluidMl: 0, proteinG: 0, tastes: ['sweet'], source: 'catalogue' },
  { id: 'cat-gel-iso', name: 'Gel isotonique', type: 'gel', servingLabel: '1 gel (60 ml)', carbsG: 22, sodiumMg: 20, caffeineMg: 0, fluidMl: 60, proteinG: 0, tastes: ['sweet'], source: 'catalogue' },
  { id: 'cat-gel-cafe', name: 'Gel caféiné', type: 'gel', servingLabel: '1 gel (40 g)', carbsG: 25, sodiumMg: 50, caffeineMg: 75, fluidMl: 0, proteinG: 0, tastes: ['sweet'], source: 'catalogue' },
  { id: 'cat-gel-gf', name: 'Gel glucose-fructose 40 g', type: 'gel', servingLabel: '1 gel (60 g)', carbsG: 40, sodiumMg: 200, caffeineMg: 0, fluidMl: 0, proteinG: 0, tastes: ['sweet'], source: 'catalogue' },
  { id: 'cat-gommes', name: 'Gommes énergétiques', type: 'chew', servingLabel: '3 gommes (30 g)', carbsG: 24, sodiumMg: 50, caffeineMg: 0, fluidMl: 0, proteinG: 0, tastes: ['sweet'], source: 'catalogue' },
  { id: 'cat-pate-fruits', name: 'Pâte de fruits', type: 'chew', servingLabel: '1 pièce (30 g)', carbsG: 20, sodiumMg: 5, caffeineMg: 0, fluidMl: 0, proteinG: 0, tastes: ['sweet'], source: 'catalogue' },
  { id: 'cat-barre', name: 'Barre énergétique céréales', type: 'bar', servingLabel: '1 barre (50 g)', carbsG: 38, sodiumMg: 80, caffeineMg: 0, fluidMl: 0, proteinG: 3, tastes: ['sweet'], source: 'catalogue' },
  { id: 'cat-barre-salee', name: 'Barre salée', type: 'bar', servingLabel: '1 barre (45 g)', carbsG: 28, sodiumMg: 300, caffeineMg: 0, fluidMl: 0, proteinG: 4, tastes: ['salty'], source: 'catalogue' },
  { id: 'cat-banane', name: 'Banane', type: 'food', servingLabel: '1 banane moyenne', carbsG: 27, sodiumMg: 1, caffeineMg: 0, fluidMl: 0, proteinG: 1, tastes: ['neutral', 'sweet'], source: 'catalogue' },
  { id: 'cat-compote', name: 'Compote en gourde', type: 'food', servingLabel: '1 gourde (90 g)', carbsG: 14, sodiumMg: 5, caffeineMg: 0, fluidMl: 0, proteinG: 0, tastes: ['sweet'], source: 'catalogue' },
  { id: 'cat-wrap', name: 'Mini wrap salé', type: 'food', servingLabel: '1 mini wrap', carbsG: 25, sodiumMg: 400, caffeineMg: 0, fluidMl: 0, proteinG: 6, tastes: ['salty'], source: 'catalogue' },
  { id: 'cat-sel', name: 'Gélule de sel', type: 'electrolyte', servingLabel: '1 gélule', carbsG: 0, sodiumMg: 215, caffeineMg: 0, fluidMl: 0, proteinG: 0, tastes: ['neutral'], source: 'catalogue' },
  { id: 'cat-recup', name: 'Boisson de récupération', type: 'recovery', servingLabel: '1 shaker (50 g dans 300 ml)', carbsG: 30, sodiumMg: 200, caffeineMg: 0, fluidMl: 300, proteinG: 20, tastes: ['sweet'], source: 'catalogue' },
];
