import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { RbacService } from '../services/rbac.service';
import { AuthService } from '../services/auth.service';
import { permissionForAdminPath } from '../../layouts/admin-dashboard-layout/admin-nav';

/**
 * Une page de l'administration ne s'ouvre que si l'utilisateur a le droit qui la fait apparaître
 * dans le menu (mêmes règles que le menu). Sinon : retour au tableau de bord, qui n'affiche
 * lui-même que ce que l'utilisateur peut voir.
 */
export const adminPageGuard: CanActivateFn = (route) => {
  const path = route.routeConfig?.path || '';
  // Le tableau de bord reste toujours accessible (il n'affiche que ce qui est autorisé) : c'est la page de repli.
  if (path === '' || path === 'dashboard') return true;
  const permission = permissionForAdminPath(path);
  // AuthService restaure la session (et donc les droits) à sa création : l'instancier avant de vérifier.
  inject(AuthService);
  if (!permission || inject(RbacService).hasPermission(permission)) return true;
  return inject(Router).createUrlTree(['/admin/dashboard']);
};
