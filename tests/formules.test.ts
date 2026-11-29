/**
 * Classeur Excel mixte (fiche 11.3, T5 et T6) : le classeur dit la meme chose
 * que le noyau sur tous les chemins (poids, charges ponctuelle, lineaire,
 * moment, glissement dans les deux sens, soulevement, non conforme), respecte
 * le gabarit commun, et son seul resultat fige est le sens de glissement.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { classeurDeCalcul, definirLangue, ecartsDeConcordance, verifierGabaritXlsx, type CartoucheXlsx, type ClasseurCalcul } from 'aedificium-ui';
import { classeurEquilibre, profilRecommande, verifierEquilibre, type Charge, type DonneesEquilibre } from '../src/index';
import { classeurDuCalcul } from '../app/src/excel';

const P = profilRecommande();
const CARTOUCHE: CartoucheXlsx = {
  titre: 'Équilibre statique',
  projet: 'Essai',
  element: 'Mur M1',
  outil: 'equilibre-statique',
  version: '0.0.0 (test)',
  norme: 'EN 1990:2002, EN 1997-1:2004',
  date: '2026-11-29',
};

const poussee: Charge = { type: 'lineaire', id: 'poussee', nature: 'G', xa: 0, za: 0, xb: 0, zb: 3, qa: 30, qb: 0, direction: 'horizontale' };

function mur(charges: Charge[] = [poussee], mu = 0.5, extra: Partial<DonneesEquilibre> = {}): DonneesEquilibre {
  return {
    segments: [{ id: 'mur', x1: 0.5, z1: 0, x2: 0.5, z2: 3, e: 1, gamma: 24 }],
    charges,
    base: { xg: 0, xd: 1, z: 0 },
    mu,
    profondeur: 1,
    ...extra,
  };
}

const CAS: Array<[string, DonneesEquilibre]> = [
  ['mur poids sous poussee triangulaire (non conforme)', mur()],
  ['mur poids, poussee faible (conforme)', mur([{ ...poussee, qa: 5 } as Charge], 0.7)],
  [
    'mur en L : deux segments, trapeze vertical, ponctuelle Q, moment G',
    {
      segments: [
        { id: 'voile', x1: 1, z1: 0.4, x2: 1, z2: 3, e: 0.3, gamma: 25 },
        { id: 'semelle', x1: 0, z1: 0.2, x2: 2.5, z2: 0.2, e: 0.4, gamma: 25 },
      ],
      charges: [
        { type: 'lineaire', id: 'terre', nature: 'G', xa: 1.15, za: 3, xb: 2.5, zb: 3, qa: 20, qb: 35, direction: 'verticale' },
        { type: 'lineaire', id: 'poussee', nature: 'G', xa: 0, za: 0, xb: 0, zb: 3, qa: 40, qb: 5, direction: 'horizontale' },
        { type: 'ponctuelle', id: 'P1', nature: 'Q', x: 1.5, z: 3, Fx: 5, Fz: 30 },
        { type: 'moment', id: 'M1', nature: 'G', M: -8 },
      ],
      base: { xg: 0, xd: 2.5, z: 0 },
      mu: 0.55,
      profondeur: 1,
    },
  ],
  ['glissement vers -x (poussee de droite a gauche)', mur([{ type: 'ponctuelle', id: 'H', nature: 'Q', x: 0.5, z: 2, Fx: -20, Fz: 0 }], 0.4)],
  ['soulevement : force montante variable', mur([{ type: 'ponctuelle', id: 'T', nature: 'Q', x: 0.5, z: 3, Fx: 0, Fz: -40 }], 0.6)],
  ['arete gauche determinante, profondeur 5 m', mur([{ type: 'ponctuelle', id: 'F', nature: 'G', x: 0.8, z: 3, Fx: -40, Fz: 10 }], 0.6, { profondeur: 5 })],
  ['segment incline, charge lineaire horizontale en B seulement', {
    segments: [{ id: 'talus', x1: 0, z1: 0.1, x2: 1.2, z2: 2.5, e: 0.5, gamma: 22 }],
    charges: [{ type: 'lineaire', id: 'eau', nature: 'Q', xa: 0, za: 0, xb: 0, zb: 2, qa: 0, qb: 15, direction: 'horizontale' }],
    base: { xg: -0.2, xd: 1.5, z: 0 },
    mu: 0.45,
    profondeur: 1,
  }],
];

function classeurDe(d: DonneesEquilibre): { c: ClasseurCalcul; r: ReturnType<typeof verifierEquilibre> } {
  const r = verifierEquilibre(d, P);
  return { c: classeurEquilibre(d, r, P, CARTOUCHE), r };
}

afterEach(() => definirLangue('fr'));

describe('concordance du classeur avec le noyau', () => {
  for (const [nom, d] of CAS) {
    it(nom, () => {
      const { c, r } = classeurDe(d);
      expect(ecartsDeConcordance(c)).toEqual([]);
      expect(verifierGabaritXlsx(classeurDeCalcul(c))).toEqual([]);
      // les verifications reprennent les valeurs du noyau
      const nomsAretes = c.verifications.slice(0, 2);
      r.renversement.forEach((rv, i) => {
        expect(nomsAretes[i].valeurSollicitation).toBe(rv.M_dst_d);
        expect(nomsAretes[i].valeurResistance).toBe(rv.M_stb_d);
      });
      expect(c.verifications[2].valeurSollicitation).toBe(r.glissement.H_d);
      expect(c.verifications[2].valeurResistance).toBe(r.glissement.R_d);
      expect(c.verifications[3].valeurSollicitation).toBe(r.soulevement.V_dst_d);
      expect(c.verifications[3].valeurResistance).toBe(r.soulevement.V_stb_d);
    });
  }

  it('couvre les deux verdicts', () => {
    const verdicts = CAS.map(([, d]) => verifierEquilibre(d, P).verdict);
    expect(verdicts).toContain('conforme');
    expect(verdicts).toContain('non-conforme');
  });

  it('couvre les deux sens de glissement et les deux aretes', () => {
    const sens = CAS.map(([, d]) => verifierEquilibre(d, P).glissement.sens);
    expect(sens).toContain(1);
    expect(sens).toContain(-1);
  });
});

describe('mode mixte : une seule valeur figee', () => {
  it('seul le sens de glissement est sans formule, et il vaut le sens du noyau', () => {
    for (const [, d] of CAS) {
      const { c, r } = classeurDe(d);
      const figees = c.calcul.flatMap((g) => g.lignes).filter((l) => l.formule === undefined);
      expect(figees.map((l) => l.nom)).toEqual(['sens_gl']);
      expect(figees[0].valeur).toBe(r.glissement.sens);
    }
  });

  it('les formules de glissement lisent le sens fige', () => {
    const { c } = classeurDe(mur());
    const gl = c.calcul.find((g) => g.titre === 'Glissement')!;
    expect(gl.lignes.find((l) => l.nom === 'H_d')!.formule).toContain('sens_gl');
  });

  it('le moment stabilisant et le bras de levier sont des formules', () => {
    const { c } = classeurDe(mur());
    const ren = c.calcul.find((g) => g.titre === 'Renversement, arête droite')!;
    for (const l of ren.lignes) expect(l.formule).toBeDefined();
  });
});

describe('noms et contenu', () => {
  it('noms valides et sans doublon', () => {
    for (const [, d] of CAS) {
      const { c } = classeurDe(d);
      const noms = [...c.donnees.flatMap((g) => g.lignes), ...c.calcul.flatMap((g) => g.lignes)].map((l) => ('nom' in l ? l.nom : undefined)).filter((n): n is string => n !== undefined);
      expect(new Set(noms).size).toBe(noms.length);
      for (const n of noms) {
        expect(n).toMatch(/^[A-Za-z_][A-Za-z0-9_]*$/);
        expect(n).not.toMatch(/^[A-Za-z]{1,3}[0-9]+$/);
        expect(['c', 'C', 'r', 'R']).not.toContain(n);
      }
    }
  });

  it('effort normal tendu : soulevement fort, glissement de resistance nulle', () => {
    const d = mur([{ type: 'ponctuelle', id: 'T', nature: 'Q', x: 0.5, z: 3, Fx: 0, Fz: -300 }]);
    const r = verifierEquilibre(d, P);
    expect(r.excentricite).toBeNull();
    expect(r.glissement.R_d).toBe(0);
    const c = classeurEquilibre(d, r, P, CARTOUCHE);
    expect(ecartsDeConcordance(c)).toEqual([]);
    expect(verifierGabaritXlsx(classeurDeCalcul(c))).toEqual([]);
    expect(c.calcul.some((g) => g.titre === 'Résultante sur la base')).toBe(false);
  });

  it('segment de poids nul : resistance nulle portee dans le classeur', () => {
    const d = mur([poussee], 0.5, { segments: [{ id: 'mur', x1: 0.5, z1: 0, x2: 0.5, z2: 3, e: 1, gamma: 0 }] });
    const r = verifierEquilibre(d, P);
    const c = classeurEquilibre(d, r, P, CARTOUCHE);
    expect(c.verifications.some((v) => v.valeurResistance === 0)).toBe(true);
    expect(ecartsDeConcordance(c)).toEqual([]);
    expect(verifierGabaritXlsx(classeurDeCalcul(c))).toEqual([]);
  });
});

describe('classeur en anglais', () => {
  const infos = { titre: 'Static equilibrium', projet: 'Test', element: 'Wall', date: '2026-11-29' };
  const textesDe = (c: ClasseurCalcul): string[] => [
    ...c.donnees.flatMap((g) => [g.titre, ...g.lignes.flatMap((l) => [l.grandeur, l.source ?? '', typeof l.valeur === 'string' ? l.valeur : ''])]),
    ...c.calcul.flatMap((g) => [g.titre, ...g.lignes.flatMap((l) => [l.grandeur, l.clause ?? ''])]),
    ...c.verifications.flatMap((v) => [v.nom, v.clause ?? '']),
  ];

  it('concordance, gabarit, et aucun libelle reste en francais', () => {
    const d = CAS[2][1];
    const r = verifierEquilibre(d, P);
    definirLangue('fr');
    const fr = classeurDuCalcul(d, r, P, infos);
    definirLangue('en');
    const en = classeurDuCalcul(d, r, P, infos);
    expect(ecartsDeConcordance(en)).toEqual([]);
    expect(verifierGabaritXlsx(classeurDeCalcul(en))).toEqual([]);
    const tf = textesDe(fr);
    const te = textesDe(en);
    expect(te).toHaveLength(tf.length);
    // les identifiants saisis par l'utilisateur (voile, semelle...) restent tels quels
    const saisis = ['voile', 'semelle', 'terre', 'poussee', 'P1', 'M1'];
    te.forEach((t, i) => {
      if (tf[i] === '') return;
      const sansIds = saisis.reduce((s, id) => s.split(id).join(''), t);
      expect(/[éèêàçôûù]|(?:\b(?:de|du|des|la|le|poids|arête)\b)/i.test(sansIds), `reste en français : « ${t} » (fr : « ${tf[i]} »)`).toBe(false);
      if (/[A-Za-zéèàç]{4,}/.test(tf[i]) && !saisis.some((id) => tf[i] === id) && !/^(Base|Segment |Direction)/.test(tf[i])) {
        // un libelle francais traduit differe de l'original, sauf mot identique
        if (!/^(Segment|Base|Direction|variable|permanent)/i.test(tf[i])) expect(t, `non traduit : « ${tf[i]} »`).not.toBe(tf[i]);
      }
    });
  });
});
