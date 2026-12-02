import { normalizeSenegalPhone, toLocalSenegalPhone, validateSenegalPhone } from './validation.utils';

describe('Téléphone sénégalais : saisie tolérante', () => {
  const ok = ['771719013', '+221771719013', '+221 77 171 90 13', '00221771719013', '221-77-171-90-13',
    '77.171.90.13', '(+221) 77 171 90 13', '+221 +221771719013', '0771719013'];
  ok.forEach((saisie) => {
    it(`accepte « ${saisie} »`, () => {
      expect(validateSenegalPhone(saisie).valid).toBeTrue();
      expect(toLocalSenegalPhone(saisie)).toBe('771719013');
      expect(normalizeSenegalPhone(saisie)).toBe('+221771719013');
    });
  });
  it('refuse un numéro trop court', () => expect(validateSenegalPhone('77 12').valid).toBeFalse());
  it('refuse un préfixe inconnu', () => expect(validateSenegalPhone('+221 12 345 67 89').valid).toBeFalse());
});
