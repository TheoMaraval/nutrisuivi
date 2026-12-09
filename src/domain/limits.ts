/** Longueur maximale d'un nom : prénom, aliment, libellé de ligne, favori (contraintes SQL). */
export const MAX_NAME_LENGTH = 80;
/** Quantité maximale d'une ligne de repas, en grammes (spec §9, `meal_items.quantity_g`). */
export const MAX_QUANTITY_G = 5000;
/** Valeur maximale d'un nutriment (spec §9). */
export const MAX_NUTRIENT_VALUE = 9999;
/** Nombre maximal de lignes dans un repas ou un favori (garde-fou de `save_meal`). */
export const MAX_MEAL_ITEMS = 50;
