import { Injectable, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, Subject, firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

/**
 * Enregistrements en arrière-plan pour les formulaires admin.
 *
 * Principe :
 *  1. le formulaire garde les fichiers EN LOCAL (aperçu) — rien n'est envoyé tant qu'on n'a pas cliqué ;
 *  2. au clic, le formulaire se ferme tout de suite et l'admin peut continuer (saisir le suivant, changer de page) ;
 *  3. ici : envoi des fichiers sur Cloudinary, puis enregistrement ;
 *  4. en cas d'échec : les fichiers déjà envoyés sont supprimés de Cloudinary, l'erreur exacte est affichée
 *     et « Corriger » rouvre le formulaire avec TOUT ce qui avait été saisi (fichiers compris) ;
 *  5. en cas de succès : les anciens fichiers remplacés sont supprimés et la page concernée est prévenue.
 */

export interface BackgroundFile {
  /** Champ du payload qui recevra l'URL (ex. 'carteRectoUrl'). */
  field: string;
  file: File;
  /** Envoi personnalisé (ex. envoi direct Cloudinary avec progression). Par défaut : POST /upload. */
  uploader?: (file: File) => Promise<string>;
}

export interface BackgroundSaveSpec {
  /** Identifiant du module (ex. 'adherents') : sert à prévenir la bonne page. */
  module: string;
  /** Texte affiché dans le panneau (ex. « Ajout de Awa Diop »). */
  label: string;
  /** Page à ouvrir pour corriger (ex. '/admin/adherents'). */
  route: string;
  payload: Record<string, any>;
  files?: BackgroundFile[];
  /** Enregistrement proprement dit (création ou modification). */
  save: (payload: Record<string, any>) => Observable<any>;
  /** URL de fichiers à supprimer de Cloudinary une fois l'enregistrement réussi (fichiers remplacés). */
  deleteOnSuccess?: string[];
  /** Tout ce qu'il faut pour rouvrir le formulaire à l'identique en cas d'erreur. */
  snapshot?: any;
}

export type BackgroundJobStatus = 'uploading' | 'saving' | 'done' | 'error';

export interface BackgroundJob {
  id: number;
  spec: BackgroundSaveSpec;
  status: BackgroundJobStatus;
  step: string;
  error?: string;
  result?: any;
}

@Injectable({ providedIn: 'root' })
export class BackgroundSaveService {
  private readonly apiUrl = environment.apiUrl;
  private nextId = 1;
  private readonly jobsSubject = new BehaviorSubject<BackgroundJob[]>([]);
  private readonly completedSubject = new Subject<BackgroundJob>();
  private readonly editRequests = new Map<string, BackgroundJob>();
  private readonly editRequestedSubject = new Subject<string>();

  /** Liste des enregistrements en cours / terminés / en échec. */
  readonly jobs$ = this.jobsSubject.asObservable();
  /** Émis à chaque enregistrement réussi (la page concernée se rafraîchit). */
  readonly completed$ = this.completedSubject.asObservable();
  /** Émis (avec le module) quand l'admin demande à corriger un enregistrement en échec. */
  readonly editRequested$ = this.editRequestedSubject.asObservable();

  constructor(private http: HttpClient, private router: Router, private zone: NgZone) {
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', (event) => {
        if (this.hasPending) {
          event.preventDefault();
          event.returnValue = 'Des enregistrements sont encore en cours.';
        }
      });
    }
  }

  get jobs(): BackgroundJob[] { return this.jobsSubject.value; }
  get hasPending(): boolean { return this.jobs.some((j) => j.status === 'uploading' || j.status === 'saving'); }

  /** Lance un enregistrement en arrière-plan et rend la main immédiatement. */
  enqueue(spec: BackgroundSaveSpec): BackgroundJob {
    const job: BackgroundJob = { id: this.nextId++, spec, status: 'uploading', step: 'En attente…' };
    this.jobsSubject.next([...this.jobs, job]);
    void this.run(job);
    return job;
  }

  retry(job: BackgroundJob) {
    if (job.status !== 'error') return;
    void this.run(job);
  }

  dismiss(job: BackgroundJob) {
    this.jobsSubject.next(this.jobs.filter((j) => j !== job));
  }

  /** Rouvre le formulaire avec les données saisies (la page récupère la demande via takeEditRequest). */
  edit(job: BackgroundJob) {
    this.dismiss(job);
    this.editRequests.set(job.spec.module, job);
    const already = this.router.url.split('?')[0] === job.spec.route;
    if (already) {
      this.editRequestedSubject.next(job.spec.module); // la page déjà affichée rouvre son formulaire
    } else {
      void this.router.navigateByUrl(job.spec.route); // la page le fera à son ouverture
    }
  }

  /** À appeler par la page : renvoie (une seule fois) la demande de correction en attente pour ce module. */
  takeEditRequest(module: string): BackgroundJob | null {
    const job = this.editRequests.get(module) || null;
    this.editRequests.delete(module);
    return job;
  }

  /** Supprime des fichiers de Cloudinary (best effort : un échec ici ne bloque rien). */
  async deleteFiles(urls: string[]): Promise<void> {
    const list = urls.filter((u) => typeof u === 'string' && u.includes('res.cloudinary.com'));
    if (list.length === 0) return;
    try {
      await firstValueFrom(this.http.post(`${this.apiUrl}/upload/delete`, { urls: list }));
    } catch {
      // ignoré volontairement
    }
  }

  private update(job: BackgroundJob, patch: Partial<BackgroundJob>) {
    Object.assign(job, patch);
    this.zone.run(() => this.jobsSubject.next([...this.jobs]));
  }

  private async defaultUpload(file: File): Promise<string> {
    const fd = new FormData();
    fd.append('file', file);
    const res: any = await firstValueFrom(this.http.post(`${this.apiUrl}/upload`, fd));
    const url = res?.url ?? res?.data?.url;
    if (!url) throw new Error(res?.message || "Réponse d'envoi invalide");
    return url;
  }

  private errorMessage(err: any, fallback: string): string {
    const server = err?.error;
    if (server && typeof server === 'object') {
      if (server.message && server.error && typeof server.error === 'string') return `${server.message} : ${server.error}`;
      if (server.message) return server.message;
    }
    if (err?.status === 0) return 'Impossible de joindre le serveur (connexion internet ?)';
    if (err?.status === 413) return 'Fichier trop volumineux';
    return err?.message || fallback;
  }

  private async run(job: BackgroundJob) {
    const { spec } = job;
    const payload = { ...spec.payload };
    const uploaded: string[] = [];
    const files = spec.files || [];

    try {
      // 1. Envoi des fichiers
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        this.update(job, { status: 'uploading', error: undefined, step: `Envoi du fichier ${i + 1}/${files.length}…` });
        try {
          const url = await (f.uploader ? f.uploader(f.file) : this.defaultUpload(f.file));
          uploaded.push(url);
          payload[f.field] = url;
        } catch (err: any) {
          throw new Error(`Échec de l'envoi de « ${f.file.name} » : ${this.errorMessage(err, 'erreur inconnue')}`);
        }
      }

      // 2. Enregistrement
      this.update(job, { status: 'saving', step: 'Enregistrement…' });
      let result: any;
      try {
        result = await firstValueFrom(spec.save(payload));
      } catch (err: any) {
        throw new Error(this.errorMessage(err, "Erreur lors de l'enregistrement"));
      }

      // 3. Succès : nettoyage des fichiers remplacés, puis notification
      if (spec.deleteOnSuccess?.length) void this.deleteFiles(spec.deleteOnSuccess);
      this.update(job, { status: 'done', step: 'Enregistré', result });
      this.zone.run(() => this.completedSubject.next(job));
      setTimeout(() => this.dismiss(job), 4000);
    } catch (err: any) {
      // Échec : on ne laisse pas de fichiers orphelins (ex. pièces d'identité) sur Cloudinary
      if (uploaded.length) void this.deleteFiles(uploaded);
      this.update(job, { status: 'error', step: 'Échec', error: err?.message || 'Erreur inconnue' });
    }
  }
}
