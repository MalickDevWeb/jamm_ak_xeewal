import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminDataService } from '../../../core/services/admin-data.service';

interface CategoryOption {
  id?: string;
  value: string;
  label: string;
}

/**
 * Liste de catégories (activités, événements…) lue dans « Quartiers & Catégories »,
 * avec ajout d'une nouvelle catégorie directement depuis le formulaire.
 *
 * Usage : <app-category-picker type="categorie_evenement" [(value)]="formData.categorie" emptyLabel="Général" [canCreate]="…" />
 */
@Component({
  selector: 'app-category-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-2">
      <div class="flex items-stretch gap-2">
        <div class="relative flex-1 min-w-0">
          <select [id]="inputId" [ngModel]="value" (ngModelChange)="select($event)" [disabled]="loading"
                  class="w-full pl-3.5 pr-9 py-2.5 bg-gray-50/60 border border-gray-200 rounded-xl text-sm text-gray-900 font-medium focus:bg-white focus:border-[#022c16] focus:ring-2 focus:ring-[#022c16]/15 transition-all outline-none appearance-none cursor-pointer disabled:opacity-60">
            <option *ngIf="emptyLabel !== null" value="">{{ emptyLabel }}</option>
            <option *ngFor="let o of options; trackBy: trackByValue" [value]="o.value">{{ o.label }}</option>
          </select>
          <i class="fa-solid fa-chevron-down text-[10px] text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
        </div>
        <button *ngIf="canCreate && !adding" type="button" (click)="startAdding()"
                class="shrink-0 px-3 rounded-xl bg-[#e6f3eb] text-[#0b7a35] text-xs font-bold hover:bg-[#d1e8d9] transition-colors flex items-center gap-1.5"
                title="Créer une nouvelle catégorie" aria-label="Créer une nouvelle catégorie">
          <i class="fa-solid fa-plus"></i><span class="hidden sm:inline">Nouvelle</span>
        </button>
      </div>

      <div *ngIf="adding" class="flex items-center gap-2 p-2 bg-[#f3faf5] border border-[#d1e8d9] rounded-xl">
        <input #newInput type="text" [(ngModel)]="newLabel" (keydown.enter)="$event.preventDefault(); create()" (keydown.escape)="cancel()"
               maxlength="40" placeholder="Nom de la catégorie" aria-label="Nom de la nouvelle catégorie"
               class="flex-1 min-w-0 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm outline-none focus:border-[#022c16]">
        <button type="button" (click)="create()" [disabled]="saving || !newLabel.trim()"
                class="shrink-0 px-3 py-2 rounded-lg bg-[#022c16] text-white text-xs font-bold disabled:opacity-50 flex items-center gap-1.5">
          <i class="fa-solid" [ngClass]="saving ? 'fa-circle-notch fa-spin' : 'fa-check'"></i> Ajouter
        </button>
        <button type="button" (click)="cancel()" class="shrink-0 w-8 h-8 rounded-lg text-gray-400 hover:bg-white" aria-label="Annuler">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <p *ngIf="error" class="text-[12px] text-red-600 font-medium">{{ error }}</p>
    </div>
  `,
})
export class CategoryPickerComponent implements OnInit, OnChanges {
  /** Type de liste dans la table Option (ex. categorie_evenement). */
  @Input({ required: true }) type!: string;
  @Input() value: string | null = '';
  @Output() valueChange = new EventEmitter<string>();
  /** Libellé du choix « aucune catégorie » ; null pour l'interdire. */
  @Input() emptyLabel: string | null = null;
  /** Affiche le bouton « Nouvelle » (selon les droits de l'admin). */
  @Input() canCreate = true;
  @Input() inputId = '';
  /** Émis quand la liste est chargée (ex. pour choisir une valeur par défaut). */
  @Output() loaded = new EventEmitter<CategoryOption[]>();

  options: CategoryOption[] = [];
  loading = false;
  adding = false;
  saving = false;
  newLabel = '';
  error = '';

  constructor(private adminData: AdminDataService, private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    this.load();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['value'] && !changes['value'].firstChange) this.ensureCurrentValueListed();
  }

  trackByValue = (_: number, o: CategoryOption) => o.value;

  load(selectValue?: string) {
    this.loading = true;
    this.adminData.getOptions(this.type).subscribe({
      next: (res: any) => {
        this.loading = false;
        this.options = (res?.data || []).map((o: any) => ({ id: o.id, value: o.value, label: o.label }));
        this.ensureCurrentValueListed();
        if (selectValue !== undefined) this.select(selectValue);
        this.loaded.emit(this.options);
        this.cdr.markForCheck();
      },
      error: () => {
        this.loading = false;
        this.error = 'Impossible de charger les catégories.';
        this.cdr.markForCheck();
      },
    });
  }

  /** Une ancienne catégorie (supprimée ou renommée depuis) reste affichée pour ne pas être perdue. */
  private ensureCurrentValueListed() {
    const v = (this.value || '').trim();
    if (v && !this.options.some((o) => o.value === v)) {
      this.options = [...this.options, { value: v, label: v }];
    }
  }

  select(v: string) {
    this.value = v;
    this.valueChange.emit(v);
  }

  startAdding() {
    this.adding = true;
    this.newLabel = '';
    this.error = '';
    setTimeout(() => (document.querySelector('app-category-picker input[aria-label="Nom de la nouvelle catégorie"]') as HTMLInputElement | null)?.focus());
  }

  cancel() {
    this.adding = false;
    this.newLabel = '';
    this.error = '';
  }

  create() {
    const label = this.newLabel.replace(/\s+/g, ' ').trim();
    if (label.length < 2) {
      this.error = 'Le nom doit contenir au moins 2 caractères.';
      return;
    }
    // Déjà présente (sans tenir compte des majuscules) : on la sélectionne simplement
    const existing = this.options.find((o) => o.label.toLowerCase() === label.toLowerCase() || o.value.toLowerCase() === label.toLowerCase());
    if (existing) {
      this.select(existing.value);
      this.cancel();
      return;
    }
    this.saving = true;
    this.error = '';
    this.adminData.createOption({ type: this.type, value: label, label, ordre: this.options.length }).subscribe({
      next: () => {
        this.saving = false;
        this.adding = false;
        this.newLabel = '';
        this.load(label);
      },
      error: (err) => {
        this.saving = false;
        this.error = err?.status === 403
          ? "Vous n'avez pas le droit de créer une catégorie."
          : err?.status === 409
            ? 'Cette catégorie existe déjà (peut-être désactivée dans « Quartiers & Catégories »).'
            : err?.error?.message || 'Impossible de créer la catégorie.';
        this.cdr.markForCheck();
      },
    });
  }
}
