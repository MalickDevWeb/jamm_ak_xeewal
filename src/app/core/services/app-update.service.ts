import { Injectable, inject } from '@angular/core';
import { NavigationError, NavigationStart, Router } from '@angular/router';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs/operators';

/**
 * Garde l'application à jour après un déploiement, sans blocage.
 *
 * 1. Page introuvable dans la version en cache : après un déploiement, le téléphone peut garder
 *    l'ancienne version dont les fichiers de page n'existent plus sur le serveur. Un clic dans le
 *    menu échouait alors sans rien afficher. On recharge directement la page demandée.
 * 2. Nouvelle version disponible : elle est appliquée au prochain changement de page
 *    (jamais au milieu d'une saisie).
 */
@Injectable({ providedIn: 'root' })
export class AppUpdateService {
  private readonly router = inject(Router);
  private readonly swUpdate = inject(SwUpdate, { optional: true });
  private updateReady = false;
  private started = false;

  init(): void {
    if (this.started || typeof window === 'undefined') return;
    this.started = true;

    // 1. Échec de chargement d'une page (fichier de l'ancienne version)
    this.router.events
      .pipe(filter((e): e is NavigationError => e instanceof NavigationError))
      .subscribe((e) => {
        if (this.isChunkLoadError(e.error)) this.hardNavigate(e.url);
      });

    if (!this.swUpdate?.isEnabled) return;

    // 2. Nouvelle version téléchargée en arrière-plan : on l'applique à la prochaine navigation
    this.swUpdate.versionUpdates
      .pipe(filter((evt): evt is VersionReadyEvent => evt.type === 'VERSION_READY'))
      .subscribe(() => (this.updateReady = true));

    this.router.events
      .pipe(filter((e): e is NavigationStart => e instanceof NavigationStart))
      .subscribe((e) => {
        if (!this.updateReady) return;
        this.updateReady = false;
        this.swUpdate!.activateUpdate().catch(() => null).finally(() => this.hardNavigate(e.url));
      });

    // Cache du service worker incohérent : rechargement complet
    this.swUpdate.unrecoverable.subscribe(() => this.hardNavigate(window.location.pathname + window.location.search));

    // Vérifie les mises à jour au démarrage puis toutes les 15 minutes
    const check = () => this.swUpdate!.checkForUpdate().catch(() => false);
    check();
    setInterval(check, 15 * 60 * 1000);
  }

  private isChunkLoadError(error: unknown): boolean {
    const msg = String((error as any)?.message || error || '');
    return /Loading chunk|ChunkLoadError|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(msg);
  }

  /** Chargement complet de l'URL, sans boucle si le problème persiste (1 fois / 15 s par URL). */
  private hardNavigate(url: string): void {
    try {
      const key = 'jamm_reload_guard';
      const last = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (last && last.url === url && Date.now() - last.at < 15_000) return;
      sessionStorage.setItem(key, JSON.stringify({ url, at: Date.now() }));
    } catch {
      /* sessionStorage indisponible : on recharge quand même */
    }
    window.location.assign(url);
  }
}
