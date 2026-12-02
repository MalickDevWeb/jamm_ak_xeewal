import { Injectable } from '@angular/core';

/**
 * Garde globale des champs de date (admin + site public).
 *
 * Le calendrier du navigateur ne propose que des dates réelles, mais une date TAPÉE à la main
 * peut être impossible (31/11, 30/02…) : le champ l'affiche alors qu'il ne contient en réalité
 * aucune valeur, et l'enregistrement part avec une date vide (ou une autre date).
 *
 * Cette garde :
 *  1. signale tout de suite le champ en rouge avec « Cette date n'existe pas » ;
 *  2. bloque le bouton d'enregistrement (Créer, Enregistrer, Publier, Ajouter…) de la même
 *     fenêtre / du même formulaire tant qu'une date est impossible, et place le curseur sur le champ.
 */
const DATE_INPUTS = 'input[type="date"], input[type="datetime-local"], input[type="month"]';
const SAVE_BUTTON = /^(\+\s*)?(cr[ée]er|enregistrer|publier|ajouter|valider|sauvegarder|envoyer|modifier|confirmer|programmer|planifier|soumettre|mettre à jour)\b/i;
const MESSAGE_CLASS = 'jx-date-error';

@Injectable({ providedIn: 'root' })
export class DateInputGuardService {
  private installed = false;

  install(): void {
    if (this.installed || typeof document === 'undefined') return;
    this.installed = true;
    for (const type of ['input', 'change', 'blur']) {
      document.addEventListener(type, (e) => this.check(e.target), true);
    }
    // Phase de capture : s'exécute AVANT le (click) d'Angular, qu'on peut donc bloquer
    document.addEventListener('click', (e) => this.guardSave(e), true);
  }

  /** Une date est impossible quand le navigateur ne peut pas la convertir (badInput). */
  private isImpossible(input: HTMLInputElement): boolean {
    return !!input.validity?.badInput;
  }

  private check(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLInputElement) || !target.matches(DATE_INPUTS)) return true;
    const bad = this.isImpossible(target);
    this.mark(target, bad);
    return !bad;
  }

  private mark(input: HTMLInputElement, bad: boolean) {
    input.setCustomValidity(bad ? "Cette date n'existe pas" : '');
    input.toggleAttribute('aria-invalid', bad);
    input.classList.toggle('jx-date-invalid', bad);
    let msg = input.parentElement?.querySelector<HTMLElement>(`:scope > .${MESSAGE_CLASS}`) || null;
    if (bad && !msg && input.parentElement) {
      msg = document.createElement('p');
      msg.className = MESSAGE_CLASS;
      msg.setAttribute('role', 'alert');
      input.insertAdjacentElement('afterend', msg);
    }
    if (msg) {
      msg.textContent = bad ? "Cette date n'existe pas (par exemple le 31/11). Choisissez une date dans le calendrier." : '';
      msg.hidden = !bad;
    }
  }

  private guardSave(e: MouseEvent) {
    const button = (e.target as HTMLElement | null)?.closest?.('button');
    if (!button || button.disabled) return;
    const label = (button.textContent || '').trim().replace(/\s+/g, ' ');
    if (!SAVE_BUTTON.test(label)) return;

    // Zone concernée : la fenêtre ou le formulaire qui contient le bouton
    const scope = button.closest('form, [role="dialog"], .fixed.inset-0') || button.closest('section, main') || document.body;
    const invalid = Array.from(scope.querySelectorAll<HTMLInputElement>(DATE_INPUTS))
      .filter((input) => input.offsetParent !== null && this.isImpossible(input));
    if (invalid.length === 0) return;

    e.preventDefault();
    e.stopImmediatePropagation();
    invalid.forEach((input) => this.mark(input, true));
    invalid[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
    invalid[0].focus({ preventScroll: true });
  }
}
