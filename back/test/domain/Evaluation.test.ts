import { describe, expect, it } from 'vitest';
import { evaluateMeasure } from '../../src/domain/card/Evaluation.js';
import { MeasuredValue } from '../../src/domain/card/MeasuredValue.js';
import { Threshold } from '../../src/domain/card/Threshold.js';

function evaluate(measure: number, threshold: number, comparison: 'AT_LEAST' | 'AT_MOST') {
  return evaluateMeasure(MeasuredValue.of(measure), Threshold.of(threshold), comparison);
}

describe('evaluateMeasure', () => {
  describe('métrique « au plus » (ex. complexité ≤ 10)', () => {
    it('est conforme sous le seuil, avec un écart de 0', () => {
      const evaluation = evaluate(8, 10, 'AT_MOST');

      expect(evaluation.conformity).toBe('CONFORM');
      expect(evaluation.deviationRate).toBe(0);
    });

    it('est conforme quand la mesure est égale au seuil', () => {
      expect(evaluate(10, 10, 'AT_MOST').conformity).toBe('CONFORM');
    });

    it('donne un écart mineur pour 12 (écart de 20 %, exemple du sujet)', () => {
      const evaluation = evaluate(12, 10, 'AT_MOST');

      expect(evaluation.conformity).toBe('MINOR_DEVIATION');
      expect(evaluation.deviationRate).toBe(0.2);
    });

    it('donne un écart majeur pour 13 (écart de 30 %, exemple du sujet)', () => {
      const evaluation = evaluate(13, 10, 'AT_MOST');

      expect(evaluation.conformity).toBe('MAJOR_DEVIATION');
      expect(evaluation.deviationRate).toBe(0.3);
    });
  });

  describe('métrique « au moins » (ex. couverture ≥ 80 %)', () => {
    it('est conforme au-dessus du seuil', () => {
      expect(evaluate(90, 80, 'AT_LEAST').conformity).toBe('CONFORM');
    });

    it('donne un écart mineur pour 64 % (écart de 20 %)', () => {
      expect(evaluate(64, 80, 'AT_LEAST').conformity).toBe('MINOR_DEVIATION');
    });

    it('donne un écart majeur pour 60 % (écart de 25 %)', () => {
      expect(evaluate(60, 80, 'AT_LEAST').conformity).toBe('MAJOR_DEVIATION');
    });
  });

  it("compte exactement 20 % comme mineur malgré les erreurs d'arrondi des décimaux", () => {
    // 0.36 / 0.3 donne 0.20000000000000004 sans arrondi
    expect(evaluate(0.36, 0.3, 'AT_MOST').conformity).toBe('MINOR_DEVIATION');
  });

  it('renvoie la mesure, le seuil et le sens de comparaison', () => {
    expect(evaluate(12, 10, 'AT_MOST')).toMatchObject({
      measuredValue: 12,
      threshold: 10,
      comparison: 'AT_MOST',
    });
  });
});
