import { Component, EventEmitter, Input, OnInit, Output, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

export type VisibilityModuleId = 'activites' | 'poles' | 'sondages' | 'evenements';

const LABELS: Record<string, string> = {
  PUBLIE: 'Publié',
  BROUILLON: 'Brouillon',
  ACTIF: 'Actif (votes ouverts)',
  CLOS: 'Clos (résultats)',
  A_VENIR: 'À venir',
  EN_COURS: 'En cours',
  TERMINE: 'Terminé',
  ANNULE: 'Annulé',
};

const HINTS: Record<VisibilityModuleId, string> = {
  activites: 'Galerie et page d’accueil',
  poles: 'Page « Nos axes »',
  sondages: 'Page « Sondages »',
  evenements: 'Page d’accueil et Agenda',
};

/**
 * « Visibilité sur le site public » : l'admin choisit quels statuts les visiteurs voient.
 * Même principe pour tous les modules ; le filtrage est fait par le serveur.
 *
 * <app-public-visibility module="activites" [items]="activites" [canEdit]="rbac.hasPermission('activities.update')" />
 */
@Component({
  selector: 'app-public-visibility',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <section class="bg-white rounded-3xl border border-gray-100 shadow-sm p-4 sm:p-5 mb-6" [attr.aria-label]="'Visibilité sur le site public'">
      <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-3 mb-3 sm:mb-4">
        <div class="min-w-0">
          <h3 class="text-[15px] sm:text-[16px] font-black text-gray-900 flex items-center gap-2"><i class="fa-solid fa-eye text-[#008d36]"></i> Visibilité sur le site public</h3>
          <p class="text-[12px] sm:text-[13px] text-gray-500 mt-0.5">
            {{ hint }} : choisissez les statuts que les visiteurs peuvent voir. Les autres restent dans l'admin.
          </p>
        </div>
        <span *ngIf="dirty" class="self-start text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full shrink-0">Modification non enregistrée</span>
      </div>

      <div *ngIf="loading" class="text-[13px] text-gray-400"><i class="fa-solid fa-circle-notch fa-spin mr-1.5"></i>Chargement…</div>

      <ng-container *ngIf="!loading">
        <div class="flex flex-wrap gap-2">
          <button *ngFor="let st of all" type="button" (click)="toggle(st)" [disabled]="!canEdit || saving"
            [attr.aria-pressed]="draft.has(st)"
            [title]="canEdit ? (draft.has(st) ? 'Visible sur le site : cliquer pour masquer' : 'Masqué : cliquer pour afficher') : 'Vous n’avez pas le droit de modifier ce réglage'"
            class="px-3.5 py-2 rounded-full text-[13px] font-bold border flex items-center gap-2 transition disabled:cursor-not-allowed"
            [ngClass]="draft.has(st) ? 'bg-[#e6f3eb] border-[#008d36] text-[#0b7a35]' : 'bg-gray-50 border-gray-200 text-gray-400 line-through'">
            <i class="fa-solid" [ngClass]="draft.has(st) ? 'fa-eye' : 'fa-eye-slash'"></i>
            {{ label(st) }}
            <span class="text-[11px] font-semibold px-1.5 rounded-full no-underline" [ngClass]="draft.has(st) ? 'bg-white text-[#0b7a35]' : 'bg-gray-200 text-gray-500'">{{ count(st) }}</span>
          </button>
        </div>

        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4">
          <p class="text-[12px] text-gray-500">
            <i class="fa-solid fa-globe text-[#008d36] mr-1"></i>
            <b class="text-gray-800">{{ visibleCount }}</b> sur {{ items?.length || 0 }} visible{{ visibleCount > 1 ? 's' : '' }} sur le site
            <span *ngIf="!draft.size" class="text-red-600 font-semibold"> · aucun statut coché : rien ne sera affiché</span>
          </p>
          <div *ngIf="canEdit" class="flex gap-2">
            <button *ngIf="dirty" type="button" (click)="reset()" class="flex-1 sm:flex-none px-4 py-2 rounded-xl text-sm font-bold text-gray-600 bg-gray-100">Annuler</button>
            <button type="button" (click)="save()" [disabled]="!dirty || saving"
              class="flex-1 sm:flex-none px-4 py-2 rounded-xl text-sm font-bold text-white bg-[#022c16] hover:bg-[#008d36] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
              <i class="fa-solid" [ngClass]="saving ? 'fa-circle-notch fa-spin' : 'fa-check'"></i> Enregistrer
            </button>
          </div>
        </div>
        <p *ngIf="message" class="mt-2 text-[12px] font-semibold" [ngClass]="messageError ? 'text-red-600' : 'text-[#0b7a35]'">{{ message }}</p>
      </ng-container>
    </section>
  `,
})
export class PublicVisibilityComponent implements OnInit {
  @Input({ required: true }) module!: VisibilityModuleId;
  /** Éléments du module (pour afficher le nombre par statut). */
  @Input() items: any[] | null = [];
  @Input() canEdit = false;
  /** Émis au chargement et après enregistrement : statuts visibles sur le site. */
  @Output() visibleChange = new EventEmitter<Set<string>>();

  all: string[] = [];
  saved = new Set<string>();
  draft = new Set<string>();
  loading = true;
  saving = false;
  message = '';
  messageError = false;

  constructor(private http: HttpClient, private cdr: ChangeDetectorRef) {}

  get hint(): string {
    return HINTS[this.module] || 'Site public';
  }

  ngOnInit() {
    this.http.get<any>(`${environment.apiUrl}/visibility/${this.module}`).subscribe({
      next: (res) => {
        this.all = res?.data?.all || [];
        this.saved = new Set(res?.data?.statuses || []);
        this.draft = new Set(this.saved);
        this.loading = false;
        this.visibleChange.emit(new Set(this.saved));
        this.cdr.markForCheck();
      },
      error: () => {
        this.loading = false;
        this.message = 'Impossible de charger le réglage de visibilité.';
        this.messageError = true;
        this.cdr.markForCheck();
      },
    });
  }

  label(st: string): string {
    return LABELS[st] || st;
  }

  /** Statut d'un élément (« CLOTURE » = Clos pour les sondages). */
  private statusOf(item: any): string {
    const s = String(item?.statut || '').toUpperCase();
    return this.module === 'sondages' && s === 'CLOTURE' ? 'CLOS' : s;
  }

  count(st: string): number {
    return (this.items || []).filter((i) => this.statusOf(i) === st).length;
  }

  get visibleCount(): number {
    return (this.items || []).filter((i) => this.saved.has(this.statusOf(i))).length;
  }

  get dirty(): boolean {
    return this.draft.size !== this.saved.size || [...this.draft].some((s) => !this.saved.has(s));
  }

  toggle(st: string) {
    const next = new Set(this.draft);
    if (next.has(st)) next.delete(st);
    else next.add(st);
    this.draft = next;
    this.message = '';
  }

  reset() {
    this.draft = new Set(this.saved);
    this.message = '';
  }

  save() {
    const statuses = this.all.filter((s) => this.draft.has(s));
    if (!statuses.length && !confirm('Aucun statut coché : plus rien ne sera visible sur le site pour ce module. Continuer ?')) return;
    this.saving = true;
    this.message = '';
    this.http.put<any>(`${environment.apiUrl}/visibility/${this.module}`, { statuses }).subscribe({
      next: (res) => {
        this.saving = false;
        this.saved = new Set(res?.data?.statuses || statuses);
        this.draft = new Set(this.saved);
        this.message = 'Enregistré : ' + (statuses.map((s) => this.label(s)).join(', ') || 'rien') + ' visible sur le site.';
        this.messageError = false;
        this.visibleChange.emit(new Set(this.saved));
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.saving = false;
        this.message = err?.status === 403 ? "Vous n'avez pas le droit de modifier ce réglage." : err?.error?.message || "Erreur lors de l'enregistrement.";
        this.messageError = true;
        this.cdr.markForCheck();
      },
    });
  }
}
