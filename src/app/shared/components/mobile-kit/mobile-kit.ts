import { ChangeDetectionStrategy, Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

/**
 * Briques de la présentation MOBILE des pages d'administration.
 * Référence : la page « Adhérents » sur téléphone (bannière, statistiques 2×2, grand bouton,
 * recherche, filtres en pastilles, cartes avec flèche, fiche d'actions qui monte du bas).
 * Chaque brique n'apparaît que sous 768 px (md:hidden) : l'affichage ordinateur ne change pas.
 */

export type MobileTone = 'green' | 'blue' | 'orange' | 'violet' | 'red' | 'amber' | 'gray' | 'teal';

/** Classes Tailwind écrites en entier (obligatoire pour que Tailwind les génère). */
const TONES: Record<MobileTone, { bg: string; text: string }> = {
  green: { bg: 'bg-[#e6f3eb]', text: 'text-[#008d36]' },
  blue: { bg: 'bg-blue-50', text: 'text-blue-600' },
  orange: { bg: 'bg-orange-50', text: 'text-orange-500' },
  violet: { bg: 'bg-violet-50', text: 'text-violet-600' },
  red: { bg: 'bg-red-50', text: 'text-red-600' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-600' },
  gray: { bg: 'bg-gray-100', text: 'text-gray-600' },
  teal: { bg: 'bg-teal-50', text: 'text-teal-600' },
};

/** Bannière verte en haut de page : icône, titre, description, bouton « Actualiser ». */
@Component({
  selector: 'app-m-hero',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block md:hidden' },
  template: `
    <div class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#e6f3eb] to-[#f3faf5] border border-[#d1e8d9] p-5 mb-4 flex items-center gap-4">
      <div class="absolute -right-6 -bottom-8 w-28 h-28 rounded-full bg-[#008d36]/15"></div>
      <div class="absolute -right-2 -top-10 w-24 h-24 rounded-full bg-white/60"></div>
      <i class="text-[#008d36] text-4xl relative shrink-0" [ngClass]="iconClass"></i>
      <div class="relative min-w-0 flex-1">
        <h2 class="text-[26px] font-black text-gray-900 leading-tight break-words">{{ title }}</h2>
        <p *ngIf="subtitle" class="text-[13px] text-gray-600">{{ subtitle }}</p>
      </div>
      <button *ngIf="refreshable" type="button" (click)="refresh.emit()" [disabled]="loading" aria-label="Actualiser"
        class="relative w-9 h-9 rounded-full bg-white/80 text-gray-600 flex items-center justify-center shrink-0 disabled:opacity-50">
        <i class="fa-solid fa-arrows-rotate text-xs" [class.fa-spin]="loading"></i>
      </button>
    </div>
  `,
})
export class MobileHeroComponent {
  @Input() icon = 'fa-layer-group';
  @Input() title = '';
  @Input() subtitle = '';
  @Input() loading = false;
  /** Affiche le bouton d'actualisation (actif si la page écoute (refresh)). */
  @Input() refreshable = true;
  @Output() refresh = new EventEmitter<void>();
  get iconClass() { return this.icon.includes('fa-solid') || this.icon.includes('fa-regular') || this.icon.includes('fa-brands') ? this.icon : `fa-solid ${this.icon}`; }
}

/** Carte de statistique (à placer dans <div class="md:hidden grid grid-cols-2 gap-3 mb-4">). */
@Component({
  selector: 'app-m-stat',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.col-span-2]': 'wide', class: 'block min-w-0' },
  template: `
    <div class="bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-3 flex items-center gap-3 min-w-0 h-full">
      <div class="w-11 h-11 rounded-full flex items-center justify-center shrink-0" [ngClass]="toneClasses.bg">
        <i [ngClass]="[iconClass, toneClasses.text]"></i>
      </div>
      <div class="min-w-0 flex-1">
        <p class="text-xl font-black text-gray-900 leading-none truncate">{{ value }}</p>
        <p class="text-[11px] text-gray-500 mt-1 leading-tight">{{ label }}</p>
      </div>
      <span *ngIf="extra" class="text-[12px] font-bold text-[#008d36] shrink-0">{{ extra }}</span>
    </div>
  `,
})
export class MobileStatComponent {
  /** Icône Font Awesome complète, ex. « fa-solid fa-users » ou « fa-regular fa-calendar ». */
  @Input() icon = 'fa-solid fa-chart-simple';
  @Input() value: string | number | null = 0;
  @Input() label = '';
  @Input() tone: MobileTone = 'green';
  /** Texte vert à droite (ex. « 25% du total »). */
  @Input() extra = '';
  /** Occupe toute la largeur (carte mise en avant sous la grille). */
  @Input() wide = false;
  get toneClasses() { return TONES[this.tone] || TONES.green; }
  get iconClass() { return this.icon.includes('fa-solid') || this.icon.includes('fa-regular') || this.icon.includes('fa-brands') ? this.icon : `fa-solid ${this.icon}`; }
}

/** Champ de recherche arrondi. Utilisation : <app-m-search [(value)]="searchTerm" placeholder="…"> */
@Component({
  selector: 'app-m-search',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block md:hidden' },
  template: `
    <div class="relative mb-3">
      <i class="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
      <input type="search" [ngModel]="value" (ngModelChange)="valueChange.emit($event)" [placeholder]="placeholder" [attr.aria-label]="placeholder"
        class="w-full bg-white border border-gray-100 rounded-full pl-11 pr-4 py-3 text-[14px] text-gray-700 shadow-[0_2px_10px_rgba(0,0,0,0.03)] focus:outline-none focus:border-[#008d36]">
    </div>
  `,
})
export class MobileSearchComponent {
  @Input() value = '';
  @Input() placeholder = 'Rechercher...';
  @Output() valueChange = new EventEmitter<string>();
}

export interface MobileChipOption { value: any; label: string; }

/**
 * Pastille de filtre (liste déroulante native par-dessus). À placer dans <div class="md:hidden chip-scroller mb-4">.
 * « primary » = pastille verte pleine (premier filtre, comme « Tous » sur Adhérents).
 */
@Component({
  selector: 'app-m-chip',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block shrink-0' },
  template: `
    <label class="relative rounded-full flex items-center gap-2 pl-3 pr-8 py-2 text-[13px] font-bold max-w-[220px]"
      [ngClass]="primary ? 'bg-[#0b7a35] text-white' : (isActive ? 'border bg-[#e6f3eb] border-[#008d36] text-[#0b7a35]' : 'border bg-gray-50 border-gray-200 text-gray-700')">
      <i class="text-xs" [ngClass]="[iconClass, primary ? '' : 'text-[#008d36]']"></i>
      <span class="truncate">{{ display }}</span>
      <i class="fa-solid fa-chevron-down text-[10px] absolute right-3"></i>
      <select [ngModel]="value" (ngModelChange)="valueChange.emit($event)" [attr.aria-label]="label" class="absolute inset-0 opacity-0 w-full">
        <option [ngValue]="emptyValue">{{ allLabel }}</option>
        <option *ngFor="let o of options" [ngValue]="o.value">{{ o.label }}</option>
      </select>
    </label>
  `,
})
export class MobileChipComponent {
  @Input() icon = 'fa-solid fa-filter';
  /** Nom du filtre, affiché quand aucune valeur n'est choisie (ex. « Statut », « Quartier »). */
  @Input() label = '';
  /** Texte de l'option « tout » dans la liste (ex. « Tous les statuts »). */
  @Input() allLabel = 'Tous';
  @Input() options: MobileChipOption[] = [];
  @Input() value: any = '';
  /** Valeur qui signifie « pas de filtre » ('' par défaut, ou 'ALL', 'all'…). */
  @Input() emptyValue: any = '';
  @Input() primary = false;
  @Output() valueChange = new EventEmitter<any>();
  get isActive() { return this.value !== this.emptyValue && this.value !== null && this.value !== undefined; }
  get display() {
    if (!this.isActive) return this.label;
    return this.options.find((o) => o.value === this.value)?.label ?? String(this.value);
  }
  get iconClass() { return this.icon.includes('fa-solid') || this.icon.includes('fa-regular') || this.icon.includes('fa-brands') ? this.icon : `fa-solid ${this.icon}`; }
}

/**
 * Carte d'élément de liste : pastille ronde (initiale ou icône), titre, badge, lignes de détail, flèche.
 * Les lignes de détail sont projetées : <p class="m-line"><i class="fa-solid fa-phone"></i>…</p>
 */
@Component({
  selector: 'app-m-card',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <button type="button" (click)="tap.emit()"
      class="w-full text-left bg-white border rounded-2xl p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex items-center gap-3 active:bg-gray-50 transition"
      [ngClass]="selected ? 'border-[#008d36] ring-1 ring-[#008d36]' : 'border-gray-100'">
      <div class="w-14 h-14 rounded-full text-white text-2xl font-black flex items-center justify-center shrink-0 relative overflow-hidden"
        [ngClass]="avatarClass || 'bg-gradient-to-br from-[#0b7a35] to-[#008d36]'">
        <img *ngIf="image && !imageFailed" [src]="image" alt="" loading="lazy" (error)="imageFailed = true" class="absolute inset-0 w-full h-full object-cover">
        <!-- Pas de photo : une image de la vidéo, affichée par le navigateur (comme YouTube) -->
        <ng-container *ngIf="(!image || imageFailed) && video">
          <video [src]="video" muted playsinline preload="metadata" aria-hidden="true" tabindex="-1" class="absolute inset-0 w-full h-full object-cover pointer-events-none"></video>
          <span class="absolute inset-0 flex items-center justify-center bg-black/15 pointer-events-none"><i class="fa-solid fa-play text-white text-sm drop-shadow"></i></span>
        </ng-container>
        <ng-container *ngIf="(!image || imageFailed) && !video">
          <i *ngIf="icon" class="text-xl" [ngClass]="iconClass"></i>
          <span *ngIf="!icon">{{ initial }}</span>
        </ng-container>
        <span *ngIf="selected" class="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-white text-[#008d36] flex items-center justify-center"><i class="fa-solid fa-circle-check text-sm"></i></span>
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-start justify-between gap-2">
          <p class="font-bold text-gray-900 text-[16px] leading-tight break-words min-w-0" [class.line-clamp-2]="clampTitle">{{ title }}</p>
          <span *ngIf="badge" class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0" [ngClass]="badgeClass || 'bg-[#e6f3eb] text-[#0b7a35]'">{{ badge }}</span>
        </div>
        <div class="m-card-lines mt-1.5 space-y-0.5 text-[13px] text-gray-500 min-w-0"><ng-content></ng-content></div>
      </div>
      <span class="w-9 h-9 rounded-full bg-gray-50 text-gray-500 flex items-center justify-center shrink-0" aria-hidden="true"><i class="fa-solid fa-chevron-right text-xs"></i></span>
    </button>
  `,
})
export class MobileCardComponent {
  @Input() title = '';
  /** Lettre affichée dans la pastille (par défaut : première lettre du titre). */
  @Input() letter = '';
  /** Icône à la place de la lettre (ex. « fa-solid fa-lightbulb »). */
  @Input() icon = '';
  /** Image à la place de la lettre (photo, affiche…). */
  @Input() set image(v: string | null) { this._image = v; this.imageFailed = false; }
  get image(): string | null { return this._image; }
  private _image: string | null = null;
  /** Image introuvable : on retombe sur la vidéo ou l'icône (au lieu d'une image cassée). */
  imageFailed = false;
  /** Vidéo dont une image sert d'aperçu quand il n'y a pas de photo. */
  @Input() video: string | null = null;
  /** Classes de fond de la pastille (par défaut : dégradé vert). */
  @Input() avatarClass = '';
  @Input() badge = '';
  @Input() badgeClass = '';
  @Input() selected = false;
  @Input() clampTitle = true;
  @Output() tap = new EventEmitter<void>();
  get initial() { return (this.letter || this.title || '?').trim().charAt(0).toUpperCase(); }
  get iconClass() { return this.icon.includes('fa-solid') || this.icon.includes('fa-regular') || this.icon.includes('fa-brands') ? this.icon : `fa-solid ${this.icon}`; }
}

/**
 * Fiche d'actions qui monte du bas de l'écran (téléphone uniquement).
 * Contenu projeté : en-tête, bloc d'informations, boutons d'action. Le bouton « Fermer » est fourni.
 */
@Component({
  selector: 'app-m-sheet',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *ngIf="open" class="md:hidden fixed inset-0 z-50 flex items-end" role="dialog" aria-modal="true" [attr.aria-label]="label">
      <div class="absolute inset-0 bg-black/40" (click)="closed.emit()"></div>
      <div class="relative w-full bg-white rounded-t-3xl p-5 pb-8 max-h-[85vh] overflow-y-auto animate-fade-in-up">
        <div class="w-10 h-1.5 bg-gray-200 rounded-full mx-auto mb-4"></div>
        <ng-content></ng-content>
        <button type="button" (click)="closed.emit()" class="w-full py-3 rounded-xl text-gray-500 font-semibold mt-2">Fermer</button>
      </div>
    </div>
  `,
})
export class MobileSheetComponent {
  @Input() open = false;
  @Input() label = 'Actions';
  @Output() closed = new EventEmitter<void>();
  @HostListener('document:keydown.escape') onEscape() { if (this.open) this.closed.emit(); }
}

/** Tout le kit, à ajouter dans `imports` d'une page. */
export const MOBILE_KIT = [
  MobileHeroComponent,
  MobileStatComponent,
  MobileSearchComponent,
  MobileChipComponent,
  MobileCardComponent,
  MobileSheetComponent,
] as const;
