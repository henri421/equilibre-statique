/**
 * Textes des infobulles d'aide des champs (aedificium-ui, `brancherAides`). PUR.
 *
 * Cle : le `data-aide` pose sur le libelle d'un champ (page statique, ou gabarit de form.ts).
 * Texte [francais, anglais], lu au rendu dans la langue courante. Une clause n'est citee
 * que si elle figure deja dans la page ou le code.
 */

import { langueCourante } from 'aedificium-ui';

const AIDES: Record<string, [string, string]> = {
  // --- Modele et base (page statique) ---
  exemple: ['Exemple prêt à calculer : le choisir charge sa saisie à la place de la saisie en cours.', 'Example ready to run: choosing it loads its input in place of the current input.'],
  mu: ['Frottement de calcul entre la base et le sol, μ<sub>d</sub>, sans dimension. Souvent 0,3 à 0,6 selon le sol et l’état de la base.', 'Design friction between the base and the ground, μ<sub>d</sub>, dimensionless. Often 0.3 to 0.6 depending on the soil and the state of the base.'],
  profondeur: ['Profondeur de l’élément prise en compte, en m. Les efforts sont multipliés par cette valeur : 1 pour un calcul par mètre de profondeur.', 'Depth of the element taken into account, in m. The forces are multiplied by this value: 1 for a calculation per metre of depth.'],
  xg: ['Abscisse de l’arête gauche de la base, en m, selon x.', 'Abscissa of the left edge of the base, in m, along x.'],
  xd: ['Abscisse de l’arête droite de la base, en m, selon x. Plus grande que x<sub>g</sub>.', 'Abscissa of the right edge of the base, in m, along x. Larger than x<sub>g</sub>.'],
  zb: ['Cote de la base, en m, selon z vers le haut.', 'Elevation of the base, in m, along z upwards.'],

  // --- Annexe nationale et coefficients partiels (page statique) ---
  annexe: ['Annexe nationale qui préremplit les coefficients partiels : valeurs recommandées ou annexe luxembourgeoise.', 'National Annex that fills in the partial factors: recommended values or the Luxembourg annex.'],
  'equ.gG_dst': ['Action permanente défavorable, renversement (EN 1990, tableau A1.2(A)) : 1,1 dans les valeurs recommandées.', 'Unfavourable permanent action, overturning (EN 1990, Table A1.2(A)): 1.1 in the recommended values.'],
  'equ.gG_stb': ['Action permanente favorable, renversement (EN 1990, tableau A1.2(A)) : 0,9 dans les valeurs recommandées.', 'Favourable permanent action, overturning (EN 1990, Table A1.2(A)): 0.9 in the recommended values.'],
  'equ.gQ_dst': ['Action variable défavorable, renversement (EN 1990, tableau A1.2(A)) : 1,5 dans les valeurs recommandées.', 'Unfavourable variable action, overturning (EN 1990, Table A1.2(A)): 1.5 in the recommended values.'],
  'equ.gQ_stb': ['Action variable favorable, renversement : 0 dans les valeurs recommandées, c’est-à-dire qu’elle n’est pas prise en compte.', 'Favourable variable action, overturning: 0 in the recommended values, meaning it is not taken into account.'],
  'glissement.gG_dst': ['Action permanente défavorable, glissement (EN 1990, tableau A1.2(B)) : 1,35 dans les valeurs recommandées.', 'Unfavourable permanent action, sliding (EN 1990, Table A1.2(B)): 1.35 in the recommended values.'],
  'glissement.gG_stb': ['Action permanente favorable, glissement (EN 1990, tableau A1.2(B)) : 1 dans les valeurs recommandées.', 'Favourable permanent action, sliding (EN 1990, Table A1.2(B)): 1 in the recommended values.'],
  'glissement.gQ_dst': ['Action variable défavorable, glissement (EN 1990, tableau A1.2(B)) : 1,5 dans les valeurs recommandées.', 'Unfavourable variable action, sliding (EN 1990, Table A1.2(B)): 1.5 in the recommended values.'],
  'glissement.gQ_stb': ['Action variable favorable, glissement : 0 dans les valeurs recommandées, c’est-à-dire qu’elle n’est pas prise en compte.', 'Favourable variable action, sliding: 0 in the recommended values, meaning it is not taken into account.'],
  'upl.gG_dst': ['Action permanente défavorable, soulèvement (EN 1997-1, tableau A.15) : 1 dans les valeurs recommandées.', 'Unfavourable permanent action, uplift (EN 1997-1, Table A.15): 1 in the recommended values.'],
  'upl.gG_stb': ['Action permanente favorable, soulèvement (EN 1997-1, tableau A.15) : 0,9 dans les valeurs recommandées.', 'Favourable permanent action, uplift (EN 1997-1, Table A.15): 0.9 in the recommended values.'],
  'upl.gQ_dst': ['Action variable défavorable, soulèvement (EN 1997-1, tableau A.15) : 1,5 dans les valeurs recommandées.', 'Unfavourable variable action, uplift (EN 1997-1, Table A.15): 1.5 in the recommended values.'],
  'upl.gQ_stb': ['Action variable favorable, soulèvement : 0 dans les valeurs recommandées, c’est-à-dire qu’elle n’est pas prise en compte.', 'Favourable variable action, uplift: 0 in the recommended values, meaning it is not taken into account.'],

  // --- Segments pesants (tableau genere, form.ts) ---
  id: ['Nom court de l’élément, repris dans le dessin et dans les résultats.', 'Short name of the element, shown in the drawing and in the results.'],
  x1: ['Abscisse du point de départ du segment, en m.', 'Abscissa of the start point of the segment, in m.'],
  z1: ['Cote du point de départ du segment, en m, vers le haut.', 'Elevation of the start point of the segment, in m, upwards.'],
  x2: ['Abscisse du point d’arrivée du segment, en m.', 'Abscissa of the end point of the segment, in m.'],
  z2: ['Cote du point d’arrivée du segment, en m, vers le haut.', 'Elevation of the end point of the segment, in m, upwards.'],
  e: ['Épaisseur du segment, perpendiculaire à son axe, en m.', 'Thickness of the segment, perpendicular to its axis, in m.'],
  gamma: ['Poids volumique du matériau, en kN/m³. Ordre de grandeur : 25 pour le béton armé, 18 à 20 pour un remblai.', 'Unit weight of the material, in kN/m3. Typical values: 25 for reinforced concrete, 18 to 20 for backfill.'],

  // --- Charges (libelles generes, form.ts) ---
  x: ['Abscisse du point d’application de la charge ponctuelle ou du moment, en m.', 'Abscissa of the point where the point load or the moment acts, in m.'],
  z: ['Cote du point d’application de la charge ponctuelle ou du moment, en m, vers le haut.', 'Elevation of the point where the point load or the moment acts, in m, upwards.'],
  Fx: ['Composante horizontale de la force ponctuelle, en kN, positive vers +x.', 'Horizontal component of the point load, in kN, positive towards +x.'],
  Fz: ['Composante verticale de la force ponctuelle, en kN, positive vers le bas.', 'Vertical component of the point load, in kN, positive downwards.'],
  xa: ['Abscisse du début de la charge linéaire, point A, en m.', 'Abscissa of the start of the linear load, point A, in m.'],
  za: ['Cote du début de la charge linéaire, point A, en m.', 'Elevation of the start of the linear load, point A, in m.'],
  xb: ['Abscisse de la fin de la charge linéaire, point B, en m.', 'Abscissa of the end of the linear load, point B, in m.'],
  zfin: ['Cote de la fin de la charge linéaire, point B, en m.', 'Elevation of the end of the linear load, point B, in m.'],
  qa: ['Intensité de la charge linéaire au point A, en kN par mètre de longueur AB.', 'Intensity of the linear load at point A, in kN per metre of length AB.'],
  qb: ['Intensité de la charge linéaire au point B, en kN par mètre de longueur AB. Égale à q<sub>A</sub> : charge uniforme ; nulle : charge triangulaire.', 'Intensity of the linear load at point B, in kN per metre of length AB. Equal to q<sub>A</sub>: uniform load; zero: triangular load.'],
  M: ['Moment appliqué, en kN.m, positif dans le sens trigonométrique (antihoraire).', 'Applied moment, in kN.m, positive counterclockwise.'],
};

/** Texte de l'aide d'une cle, dans la langue courante ; `undefined` si la cle n'a pas d'aide. */
export function aide(cle: string): string | undefined {
  const a = AIDES[cle];
  return a ? a[langueCourante() === 'en' ? 1 : 0] : undefined;
}

/** Toutes les cles qui ont une aide. */
export const CLES_AIDE: readonly string[] = Object.keys(AIDES);

/** Attribut `data-aide` d'une balise generee, vide si la cle n'a pas d'aide. */
export const attributAide = (cle: string): string => (AIDES[cle] ? ` data-aide="${cle}"` : '');
