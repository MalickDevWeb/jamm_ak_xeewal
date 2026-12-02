import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BackgroundJob, BackgroundSaveService } from '../../../core/services/background-save.service';

/** Panneau flottant listant les enregistrements en arrière-plan (en cours, réussis, en échec). */
@Component({
  selector: 'app-background-saves-panel',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *ngIf="saves.jobs$ | async as jobs">
      <div *ngIf="jobs.length > 0"
           class="fixed z-[90] bottom-3 left-3 right-3 sm:left-auto sm:right-5 sm:bottom-5 sm:w-[380px] space-y-2"
           role="status" aria-live="polite">
        <div *ngFor="let job of jobs; trackBy: trackById"
             class="bg-white rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.12)] border p-3.5 flex items-start gap-3"
             [ngClass]="{
               'border-gray-100': job.status === 'uploading' || job.status === 'saving',
               'border-emerald-200': job.status === 'done',
               'border-red-200': job.status === 'error'
             }">
          <div class="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
               [ngClass]="{
                 'bg-gray-50 text-[#008d36]': job.status === 'uploading' || job.status === 'saving',
                 'bg-emerald-50 text-emerald-600': job.status === 'done',
                 'bg-red-50 text-red-600': job.status === 'error'
               }">
            <i *ngIf="job.status === 'uploading' || job.status === 'saving'" class="fa-solid fa-circle-notch fa-spin"></i>
            <i *ngIf="job.status === 'done'" class="fa-solid fa-check"></i>
            <i *ngIf="job.status === 'error'" class="fa-solid fa-triangle-exclamation"></i>
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-[13px] font-bold text-gray-900 leading-tight break-words">{{ job.spec.label }}</p>
            <p *ngIf="job.status !== 'error'" class="text-[12px] text-gray-500 mt-0.5">{{ job.step }}</p>
            <p *ngIf="job.status === 'error'" class="text-[12px] text-red-600 mt-0.5 break-words">{{ job.error }}</p>
            <div *ngIf="job.status === 'error'" class="flex flex-wrap gap-2 mt-2">
              <button (click)="saves.edit(job)" class="px-3 py-1.5 rounded-lg bg-[#022c16] text-white text-[12px] font-bold">
                <i class="fa-solid fa-pen text-[10px] mr-1"></i> Corriger
              </button>
              <button (click)="saves.retry(job)" class="px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 text-[12px] font-bold">
                <i class="fa-solid fa-rotate-right text-[10px] mr-1"></i> Réessayer
              </button>
              <button (click)="saves.dismiss(job)" class="px-3 py-1.5 rounded-lg text-gray-500 text-[12px] font-semibold">Abandonner</button>
            </div>
          </div>
          <button *ngIf="job.status === 'done'" (click)="saves.dismiss(job)" aria-label="Fermer" class="text-gray-400 hover:text-gray-600 w-6 h-6 shrink-0">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      </div>
    </ng-container>
  `,
})
export class BackgroundSavesPanelComponent {
  constructor(public saves: BackgroundSaveService) {}
  trackById(_: number, job: BackgroundJob) { return job.id; }
}
