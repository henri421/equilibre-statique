/**
 * Description du calcul pour le classeur Excel commun (fiche 11.3, T5) :
 * les saisies, les formules en syntaxe Excel avec noms definis, et les
 * valeurs du noyau a mettre en cache. La mise en page est celle
 * d'aedificium-ui (`classeurDeCalcul`) ; ce module ne fournit que des donnees.
 *
 * Mode MIXTE : les actions elementaires, les bras de levier, les moments, les
 * sommes ponderees et la position de la resultante sont des formules. Une seule
 * grandeur est figee (sans formule) : le sens de glissement critique, resultat
 * de la comparaison des deux sens par le noyau. Les formules du glissement la
 * lisent. Le classeur verrouille alors ses donnees (aedificium-ui).
 *
 * Le classeur represente le cas calcule : le nombre de segments et de charges,
 * la nature (G ou Q) et la direction de chaque action y sont figes ; un
 * trapeze y est decoupe en deux triangles comme dans le noyau, et un triangle
 * d'intensite nulle n'y figure pas.
 *
 * Import de TYPES seulement : le noyau reste sans dependance a l'execution.
 * Unites : m, kN, kN·m, kN/m3.
 */

import type { CartoucheXlsx, ClasseurCalcul, GroupeXlsx, LigneCalculXlsx, LigneDonneeXlsx, VerificationXlsx } from 'aedificium-ui';
import type { Charge, DonneesEquilibre, ResultatEquilibre } from './equilibre';
import type { JeuEquilibre, ProfilEquilibre, ValeurSourcee } from './profil';

/** Plus petit nombre de decimales (0 a 3) qui ecrit la valeur sans la deformer. */
function decimalesDe(v: number): number {
  for (let d = 0; d < 3; d++) if (Math.abs(Number(v.toFixed(d)) - v) < 1e-9) return d;
  return 3;
}

/** Source abregee a sa table (la colonne Source est etroite) ; une valeur imposee le dit. */
function court(s: ValeurSourcee): string {
  if (s.source.includes('imposée')) return 'valeur imposée';
  const t = /tableau [^,]+/.exec(s.source);
  return t === null ? s.source : t[0];
}

const donnee = (grandeur: string, symbole: string, nom: string, valeur: number, unite: string, decimales?: number, source?: string): LigneDonneeXlsx => ({
  grandeur, symbole, nom, valeur, unite, decimales: decimales ?? decimalesDe(valeur), source,
});
const texte = (grandeur: string, valeur: string): LigneDonneeXlsx => ({ grandeur, symbole: '', valeur, unite: '' });
const calcul = (grandeur: string, symbole: string, nom: string, formule: string | undefined, valeur: number, unite: string, clause?: string, decimales?: number): LigneCalculXlsx => ({
  grandeur, symbole, nom, formule, valeur, unite, clause, decimales,
});

/** Somme de termes ; « 0 » quand il n'y en a pas. */
const somme = (termes: string[]): string => (termes.length === 0 ? '0' : termes.join('+'));

type JeuCle = 'equ' | 'glissement' | 'upl';
const SUFFIXE: Record<JeuCle, string> = { equ: 'EQU', glissement: 'GLI', upl: 'UPL' };
const TITRE_JEU: Record<JeuCle, string> = { equ: 'renversement (EQU)', glissement: 'glissement (STR/GEO)', upl: 'soulèvement (UPL)' };
const CLAUSE: Record<JeuCle, string> = { equ: 'EN 1990, tableau A1.2(A)', glissement: 'EN 1990, tableau A1.2(B)', upl: 'EN 1997-1, tableau A.15' };

/** Nom du coefficient partiel d'une action : nature G ou Q, defavorable ou favorable, jeu. */
function coef(nature: 'G' | 'Q', destabilisant: boolean, jeu: JeuCle): string {
  return `g${nature}_${destabilisant ? 'dst' : 'stb'}_${SUFFIXE[jeu]}`;
}

/** Une action elementaire decrite en formules, rangee dans l'ordre de `actionsElementaires`. */
interface Action {
  origine: string;
  nature: 'G' | 'Q';
  /** Prefixe des noms : a1, a2... */
  cle: string;
  /** Formules ; null : composante nulle, sans ligne. */
  fx: string | null;
  fz: string | null;
  x: string | null;
  z: string | null;
  couple: string | null;
}

/** Les actions de la saisie en formules, dans l'ordre exact de `actionsElementaires`. */
function actionsEnFormules(d: DonneesEquilibre): Action[] {
  const liste: Omit<Action, 'cle'>[] = [];
  d.segments.forEach((_s, i) => {
    const k = `seg${i + 1}`;
    const L = `SQRT(POWER(${k}_x2-${k}_x1,2)+POWER(${k}_z2-${k}_z1,2))`;
    liste.push({
      origine: `poids de ${d.segments[i].id}`,
      nature: 'G',
      fx: null,
      fz: `-${k}_gamma*${k}_e*${L}*prof`,
      x: `(${k}_x1+${k}_x2)/2`,
      z: `(${k}_z1+${k}_z2)/2`,
      couple: null,
    });
  });
  d.charges.forEach((c: Charge, i) => {
    const k = `ch${i + 1}`;
    if (c.type === 'ponctuelle') {
      liste.push({ origine: c.id, nature: c.nature, fx: `${k}_Fx*prof`, fz: `-${k}_Fz*prof`, x: `${k}_x`, z: `${k}_z`, couple: null });
    } else if (c.type === 'moment') {
      liste.push({ origine: c.id, nature: c.nature, fx: null, fz: null, x: null, z: null, couple: `${k}_M*prof` });
    } else {
      const L = `SQRT(POWER(${k}_xb-${k}_xa,2)+POWER(${k}_zb-${k}_za,2))`;
      for (const [q, nom] of [[c.qa, 'A'], [c.qb, 'B']] as const) {
        if (q === 0) continue;
        const R = `${nom === 'A' ? `${k}_qa` : `${k}_qb`}*${L}*prof/2`;
        const part = nom === 'A' ? '/3' : '*2/3';
        liste.push({
          origine: `${c.id}, triangle en ${nom}`,
          nature: c.nature,
          fx: c.direction === 'horizontale' ? R : null,
          fz: c.direction === 'verticale' ? `-${R}` : null,
          x: `${k}_xa+(${k}_xb-${k}_xa)${part}`,
          z: `${k}_za+(${k}_zb-${k}_za)${part}`,
          couple: null,
        });
      }
    }
  });
  return liste.map((a, i) => ({ ...a, cle: `a${i + 1}` }));
}

/** Lignes de donnees d'un jeu de coefficients : G et Q, destabilisant et stabilisant. */
function lignesJeu(jeu: JeuCle, j: JeuEquilibre): LigneDonneeXlsx[] {
  const t = TITRE_JEU[jeu];
  const c = (nature: 'G' | 'Q', dst: boolean, v: ValeurSourcee): LigneDonneeXlsx =>
    donnee(`${nature} ${dst ? 'déstabilisante' : 'stabilisante'}, ${t}`, `γ_${nature},${dst ? 'dst' : 'stb'}`, coef(nature, dst, jeu), v.valeur, '-', 3, court(v));
  return [c('G', true, j.gG_dst), c('G', false, j.gG_stb), c('Q', true, j.gQ_dst), c('Q', false, j.gQ_stb)];
}

/** Donnees d'une charge : sa nature, sa direction et ses coordonnees. */
function groupeCharge(c: Charge, i: number): GroupeXlsx<LigneDonneeXlsx> {
  const k = `ch${i + 1}`;
  const nature = texte('Nature de l’action', c.nature === 'G' ? 'permanente (G)' : 'variable (Q)');
  if (c.type === 'ponctuelle') {
    return {
      titre: `Charge ${c.id}`,
      lignes: [
        nature,
        donnee('Abscisse du point d’application', 'x', `${k}_x`, c.x, 'm'),
        donnee('Cote du point d’application', 'z', `${k}_z`, c.z, 'm'),
        donnee('Composante horizontale (vers +x)', 'F_x', `${k}_Fx`, c.Fx, 'kN'),
        donnee('Composante verticale (vers le bas)', 'F_z', `${k}_Fz`, c.Fz, 'kN'),
      ],
    };
  }
  if (c.type === 'moment') {
    return { titre: `Charge ${c.id}`, lignes: [nature, donnee('Moment (sens trigonométrique)', 'M', `${k}_M`, c.M, 'kN·m')] };
  }
  return {
    titre: `Charge ${c.id}`,
    lignes: [
      nature,
      texte('Direction', c.direction),
      donnee('Abscisse du point A', 'x_A', `${k}_xa`, c.xa, 'm'),
      donnee('Cote du point A', 'z_A', `${k}_za`, c.za, 'm'),
      donnee('Abscisse du point B', 'x_B', `${k}_xb`, c.xb, 'm'),
      donnee('Cote du point B', 'z_B', `${k}_zb`, c.zb, 'm'),
      donnee('Intensité en A, par mètre de AB', 'q_A', `${k}_qa`, c.qa, 'kN/m'),
      donnee('Intensité en B, par mètre de AB', 'q_B', `${k}_qb`, c.qb, 'kN/m'),
    ],
  };
}

/**
 * Le classeur du calcul : donnees, calcul et verifications. Une resistance nulle
 * (taux infini) est portee comme les autres verifications.
 */
export function classeurEquilibre(d: DonneesEquilibre, r: ResultatEquilibre, p: ProfilEquilibre, cartouche: CartoucheXlsx): ClasseurCalcul {
  const acts = actionsEnFormules(d);
  if (acts.length !== r.elementaires.length) throw new Error('Classeur : les actions du classeur et celles du noyau diffèrent.');
  acts.forEach((a, i) => {
    if (a.origine !== r.elementaires[i].origine) throw new Error(`Classeur : l'action ${a.origine} ne correspond pas à ${r.elementaires[i].origine}.`);
  });

  // --- Donnees, dans l'ordre de la note : geometrie, hypotheses, charges ---
  const donnees: GroupeXlsx<LigneDonneeXlsx>[] = [
    {
      titre: 'Base',
      lignes: [
        donnee('Abscisse de l’arête gauche', 'x_g', 'x_g', d.base.xg, 'm'),
        donnee('Abscisse de l’arête droite', 'x_d', 'x_d', d.base.xd, 'm'),
        donnee('Cote de la base', 'z_b', 'z_b', d.base.z, 'm'),
        donnee('Profondeur prise en compte', 'p', 'prof', d.profondeur, 'm'),
      ],
    },
    ...d.segments.map((s, i): GroupeXlsx<LigneDonneeXlsx> => {
      const k = `seg${i + 1}`;
      return {
        titre: `Segment ${s.id}`,
        lignes: [
          donnee('Abscisse du point 1', 'x_1', `${k}_x1`, s.x1, 'm'),
          donnee('Cote du point 1', 'z_1', `${k}_z1`, s.z1, 'm'),
          donnee('Abscisse du point 2', 'x_2', `${k}_x2`, s.x2, 'm'),
          donnee('Cote du point 2', 'z_2', `${k}_z2`, s.z2, 'm'),
          donnee('Épaisseur', 'e', `${k}_e`, s.e, 'm'),
          donnee('Poids volumique', 'γ', `${k}_gamma`, s.gamma, 'kN/m³'),
        ],
      };
    }),
    {
      titre: 'Hypothèses',
      lignes: [
        donnee('Frottement de calcul à la base', 'μ', 'mu', d.mu, '-'),
        ...lignesJeu('equ', p.equ),
        ...lignesJeu('glissement', p.glissement),
        ...lignesJeu('upl', p.upl),
      ],
    },
    ...d.charges.map(groupeCharge),
  ];

  // --- Actions elementaires ---
  const grpActions: GroupeXlsx<LigneCalculXlsx>[] = acts.map((a, i) => {
    const e = r.elementaires[i];
    const L: LigneCalculXlsx[] = [];
    if (a.couple !== null) {
      L.push(calcul('Couple (sens trigonométrique)', 'C', `${a.cle}_C`, a.couple, e.C, 'kN·m'));
    } else {
      if (a.fx !== null) L.push(calcul('Composante horizontale (vers +x)', 'F_x', `${a.cle}_Fx`, a.fx, e.Fx, 'kN'));
      if (a.fz !== null) L.push(calcul('Composante verticale (vers le haut)', 'F_z', `${a.cle}_Fz`, a.fz, e.Fz, 'kN'));
      const F = r.renversement[0].lignes[i].F;
      const parts = [a.fx === null ? null : `POWER(${a.cle}_Fx,2)`, a.fz === null ? null : `POWER(${a.cle}_Fz,2)`].filter((x): x is string => x !== null);
      L.push(calcul('Intensité de la charge', 'F', `${a.cle}_F`, `SQRT(${parts.join('+')})`, F, 'kN'));
      L.push(calcul('Abscisse du point d’application', 'x', `${a.cle}_x`, a.x as string, e.x, 'm'));
      L.push(calcul('Cote du point d’application', 'z', `${a.cle}_z`, a.z as string, e.z, 'm'));
    }
    return { titre: `Action : ${a.origine}`, lignes: L };
  });

  // --- Renversement autour de chaque arete ---
  const grpRenversement: GroupeXlsx<LigneCalculXlsx>[] = r.renversement.map((rv) => {
    const gauche = rv.pivot === 'gauche';
    const sfx = gauche ? 'gau' : 'dro';
    const xp = gauche ? 'x_g' : 'x_d';
    const L: LigneCalculXlsx[] = [];
    const dstTermes: string[] = [];
    const stbTermes: string[] = [];
    acts.forEach((a, i) => {
      const lg = rv.lignes[i];
      const n = `${sfx}${i + 1}`;
      const M = `M_${n}`;
      let formuleM: string;
      if (a.couple !== null) {
        formuleM = `${a.cle}_C`;
      } else {
        const t1 = a.fz === null ? '' : `(${a.cle}_x-${xp})*${a.cle}_Fz`;
        const t2 = a.fx === null ? '' : `(${a.cle}_z-z_b)*${a.cle}_Fx`;
        formuleM = t1 === '' ? `-${t2}` : t2 === '' ? t1 : `${t1}-${t2}`;
      }
      L.push(calcul(`Moment : ${a.origine}`, 'M', M, formuleM, lg.M, 'kN·m'));
      if (a.couple === null) {
        L.push(calcul(`Bras de levier : ${a.origine}`, 'd', `d_${n}`, `IF(${a.cle}_F=0,0,ABS(${M})/${a.cle}_F)`, lg.d ?? 0, 'm'));
      }
      const gd = coef(a.nature, true, 'equ');
      const gs = coef(a.nature, false, 'equ');
      // Arete gauche : destabilisants les moments positifs ; arete droite : les negatifs.
      const dst = gauche ? `IF(${M}>0,${gd}*${M},0)` : `IF(${M}<0,-${gd}*${M},0)`;
      const stb = gauche ? `IF(${M}<0,-${gs}*${M},0)` : `IF(${M}>0,${gs}*${M},0)`;
      L.push(calcul(`Moment stabilisant de calcul : ${a.origine}`, 'M_stb', `Mstb_${n}`, stb, lg.role === 'stabilisant' ? lg.Md : 0, 'kN·m'));
      L.push(calcul(`Moment déstabilisant de calcul : ${a.origine}`, 'M_dst', `Mdst_${n}`, dst, lg.role === 'destabilisant' ? lg.Md : 0, 'kN·m'));
      stbTermes.push(`Mstb_${n}`);
      dstTermes.push(`Mdst_${n}`);
    });
    L.push(calcul('Moment stabilisant total', 'M_stb,d', `Mstb_${sfx}`, somme(stbTermes), rv.M_stb_d, 'kN·m', 'tableau A1.2(A)'));
    L.push(calcul('Moment déstabilisant total', 'M_dst,d', `Mdst_${sfx}`, somme(dstTermes), rv.M_dst_d, 'kN·m', 'tableau A1.2(A)'));
    return { titre: `Renversement, arête ${rv.pivot}`, lignes: L };
  });

  // --- Glissement : le sens critique est le resultat d'une recherche, fige ---
  const g = r.glissement;
  const termesH: string[] = [];
  const termesN: string[] = [];
  const termesVd: string[] = [];
  const termesVs: string[] = [];
  for (const a of acts) {
    if (a.fx !== null) {
      const f = `${a.cle}_Fx`;
      termesH.push(`IF(sens_gl*${f}>0,${coef(a.nature, true, 'glissement')}*sens_gl*${f},${coef(a.nature, false, 'glissement')}*sens_gl*${f})`);
    }
    if (a.fz !== null) {
      const f = `${a.cle}_Fz`;
      termesN.push(`IF(${f}<0,-${coef(a.nature, false, 'glissement')}*${f},-${coef(a.nature, true, 'glissement')}*${f})`);
      termesVd.push(`IF(${f}>0,${coef(a.nature, true, 'upl')}*${f},0)`);
      termesVs.push(`IF(${f}<0,-${coef(a.nature, false, 'upl')}*${f},0)`);
    }
  }
  const grpGlissement: GroupeXlsx<LigneCalculXlsx> = {
    titre: 'Glissement',
    lignes: [
      calcul('Sens du glissement vérifié (+1 vers +x)', 'sens', 'sens_gl', undefined, g.sens, '-', undefined, 0),
      calcul('Effort horizontal de calcul', 'H_d', 'H_d', somme(termesH), g.H_d, 'kN', 'tableau A1.2(B)'),
      calcul('Effort normal de calcul', 'N_d', 'N_d', somme(termesN), g.N_d, 'kN', 'tableau A1.2(B)'),
      calcul('Résistance de calcul au glissement', 'R_d', 'R_d', 'MAX(0,mu*N_d)', g.R_d, 'kN', 'R_d = mu_d N_d'),
    ],
  };
  const grpSoulevement: GroupeXlsx<LigneCalculXlsx> = {
    titre: 'Soulèvement',
    lignes: [
      calcul('Action verticale déstabilisante', 'V_dst,d', 'V_dst_d', somme(termesVd), r.soulevement.V_dst_d, 'kN', 'tableau A.15'),
      calcul('Action verticale stabilisante', 'V_stb,d', 'V_stb_d', somme(termesVs), r.soulevement.V_stb_d, 'kN', 'tableau A.15'),
    ],
  };

  // --- Resultante caracteristique sur la base (calcul local du moment : le noyau ne le rend pas) ---
  const grpResultante: GroupeXlsx<LigneCalculXlsx>[] = [];
  if (r.excentricite !== null) {
    const ex = r.excentricite;
    const xc = (d.base.xg + d.base.xd) / 2;
    const Mc = r.elementaires.reduce((s, e) => s + (e.C !== 0 ? e.C : (e.x - xc) * e.Fz - (e.z - d.base.z) * e.Fx), 0);
    const tMc = acts.map((a) => {
      if (a.couple !== null) return `${a.cle}_C`;
      const t1 = a.fz === null ? '' : `(${a.cle}_x-(x_g+x_d)/2)*${a.cle}_Fz`;
      const t2 = a.fx === null ? '' : `(${a.cle}_z-z_b)*${a.cle}_Fx`;
      return t1 === '' ? `-${t2}` : t2 === '' ? t1 : `${t1}-${t2}`;
    });
    const tN = acts.filter((a) => a.fz !== null).map((a) => `${a.cle}_Fz`);
    grpResultante.push({
      titre: 'Résultante sur la base',
      lignes: [
        calcul('Effort normal caractéristique (compression +)', 'N', 'N_car', `-(${somme(tN)})`, ex.N, 'kN'),
        calcul('Moment caractéristique au milieu de la base', 'M_c', 'M_car', somme(tMc), Mc, 'kN·m'),
        calcul('Largeur de la base', 'B', 'B_base', 'x_d-x_g', ex.B, 'm'),
        calcul('Abscisse de la résultante', 'x_R', 'x_R', '(x_g+x_d)/2-M_car/N_car', ex.xR, 'm'),
        calcul('Excentricité de la résultante', 'e', 'e_R', 'ABS(x_R-(x_g+x_d)/2)', ex.e, 'm'),
      ],
    });
  }

  // --- Verifications : une par ligne de la note ---
  const verifications: VerificationXlsx[] = [
    ...r.renversement.map((rv): VerificationXlsx => {
      const sfx = rv.pivot === 'gauche' ? 'gau' : 'dro';
      return {
        nom: `Renversement autour de l'arête ${rv.pivot}`,
        sollicitation: `Mdst_${sfx}`,
        resistance: `Mstb_${sfx}`,
        unite: 'kN·m',
        valeurSollicitation: rv.M_dst_d,
        valeurResistance: rv.M_stb_d,
        clause: CLAUSE.equ,
      };
    }),
    {
      nom: `Glissement vers ${g.sens > 0 ? '+x' : '-x'}`,
      sollicitation: 'H_d',
      resistance: 'R_d',
      unite: 'kN',
      valeurSollicitation: g.H_d,
      valeurResistance: g.R_d,
      clause: CLAUSE.glissement,
    },
    {
      nom: 'Soulèvement',
      sollicitation: 'V_dst_d',
      resistance: 'V_stb_d',
      unite: 'kN',
      valeurSollicitation: r.soulevement.V_dst_d,
      valeurResistance: r.soulevement.V_stb_d,
      clause: CLAUSE.upl,
    },
  ];

  return {
    cartouche,
    donnees,
    calcul: [...grpActions, ...grpRenversement, grpGlissement, grpSoulevement, ...grpResultante],
    verifications,
  };
}
