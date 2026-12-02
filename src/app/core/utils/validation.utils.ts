/**
 * Utilitaires de validation frontend partagés.
 *
 * Ces fonctions sont utilisées pour la validation de premier niveau
 * (côté client) avant tout appel API. Elles ne remplacent PAS la
 * validation backend, mais permettent d'éviter des requêtes inutiles
 * et d'offrir un feedback immédiat à l'utilisateur.
 *
 * Contexte : numéros de téléphone sénégalais au format +221XXXXXXXXX
 * (9 chiffres après l'indicatif, opérateurs : 77, 78, 76, 70, 75).
 */

export interface ValidationResult {
  valid: boolean;
  message?: string;
}

// Préfixes d'opérateurs sénégalais autorisés
const SN_OPERATOR_PREFIXES = ['77', '78', '76', '70', '75'];

/**
 * Nettoie un numéro de téléphone : ne garde que les chiffres
 * (retire espaces, tirets, points, parenthèses, « + », lettres…).
 */
export function cleanPhoneNumber(phone: string | null | undefined): string {
  if (!phone) return '';
  return String(phone).replace(/\D/g, '');
}

/**
 * Ramène un numéro saisi n'importe comment aux 9 chiffres locaux sénégalais.
 * Tolère : +221 77 123 45 67 · 00221771234567 · 221-77-123-45-67 · 77.123.45.67 ·
 * indicatif tapé deux fois (le champ affiche déjà +221) · 0 devant (0771234567).
 */
export function toLocalSenegalPhone(phone: string | null | undefined): string {
  let digits = cleanPhoneNumber(phone);
  // Indicatif international, éventuellement répété (« +221 » déjà affiché devant le champ)
  for (let i = 0; i < 3 && digits.length > 9; i++) {
    if (digits.startsWith('00221')) digits = digits.substring(5);
    else if (digits.startsWith('221')) digits = digits.substring(3);
    else break;
  }
  // 0 national ajouté devant
  if (digits.length === 10 && digits.startsWith('0')) digits = digits.substring(1);
  return digits;
}

/**
 * Valide un numéro de téléphone sénégalais (voir toLocalSenegalPhone pour les formats tolérés).
 * Vérifie que le numéro commence par un préfixe d'opérateur sénégalais valide.
 */
export function validateSenegalPhone(phone: string | null | undefined): ValidationResult {
  if (!phone || !String(phone).trim()) {
    return { valid: false, message: 'Le numéro de téléphone est obligatoire.' };
  }

  const local = toLocalSenegalPhone(phone);

  if (!/^\d{9}$/.test(local)) {
    return { valid: false, message: 'Le numéro doit contenir 9 chiffres (ex : 77 123 45 67).' };
  }

  const prefix = local.substring(0, 2);
  if (!SN_OPERATOR_PREFIXES.includes(prefix)) {
    return {
      valid: false,
      message: 'Préfixe "' + prefix + '" non reconnu. Utilisez un numéro sénégalais valide (77, 78, 76, 70, 75).',
    };
  }

  return { valid: true };
}

/**
 * Normalise un numéro de téléphone au format international +221XXXXXXXXX.
 * Retourne le numéro normalisé ou null si invalide.
 */
export function normalizeSenegalPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  if (!validateSenegalPhone(phone).valid) return null;
  return '+221' + toLocalSenegalPhone(phone);
}

/**
 * Valide un champ texte obligatoire (prénom, nom, etc.).
 * Renvoie un message d'erreur si invalide, null sinon.
 */
export function requireText(value: string | null | undefined, label: string = 'Ce champ'): string | null {
  if (!value || !String(value).trim()) {
    return label + ' est obligatoire.';
  }
  if (String(value).trim().length < 2) {
    return label + ' doit contenir au moins 2 caractères.';
  }
  if (String(value).trim().length > 80) {
    return label + ' ne peut pas dépasser 80 caractères.';
  }
  return null;
}

/**
 * Valide un mot de passe : minimum 6 caractères, max 128.
 * Renvoie un message d'erreur ou null.
 */
export function validatePassword(password: string | null | undefined, minLength: number = 6): string | null {
  if (!password) {
    return 'Le mot de passe est obligatoire.';
  }
  if (password.length < minLength) {
    return 'Le mot de passe doit contenir au moins ' + minLength + ' caractères.';
  }
  if (password.length > 128) {
    return 'Le mot de passe ne peut pas dépasser 128 caractères.';
  }
  return null;
}

/**
 * Valide qu'une date de fin est postérieure ou égale à une date de début.
 * Format attendu : YYYY-MM-DD (renvoyé par les input type="date").
 */
export function validateDateRange(startDate: string, endDate: string): string | null {
  if (!startDate || !endDate) return null; // pas de range complet → pas d'erreur
  if (startDate > endDate) {
    return 'La date de fin doit être postérieure ou égale à la date de début.';
  }
  return null;
}

/**
 * Valide un fichier image (taille + type MIME).
 * Retourne un message d'erreur ou null.
 */
export function validateImageFile(file: File | null | undefined, maxSizeMB: number = 5): string | null {
  if (!file) return 'Aucune image sélectionnée.';
  if (!file.type || !file.type.startsWith('image/')) {
    return 'Veuillez sélectionner une image (JPG, PNG, WEBP).';
  }
  if (file.size > maxSizeMB * 1024 * 1024) {
    return 'L\'image est trop lourde (max ' + maxSizeMB + 'MB).';
  }
  return null;
}
