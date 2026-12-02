/**
 * Vignette d'un ensemble de médias (activités, visites…), même règle partout :
 *   1. la première PHOTO trouvée (même si l'activité est marquée « Vidéo ») ;
 *   2. sinon, pour une vidéo YouTube : sa miniature officielle ;
 *   3. sinon, pour une autre vidéo : mediaPreviewVideo() donne la vidéo dont le NAVIGATEUR
 *      affiche une image (à 1 s), comme YouTube. Cloudinary refuse de produire une image à
 *      partir d'une vidéo sur ce compte (transformations strictes : 401), d'où ce choix ;
 *   4. sinon null (l'écran affiche alors une icône).
 */
const VIDEO_EXT = /\.(mp4|webm|ogg|ogv|mov|m4v|avi|mkv)(?:[?#].*)?$/i;

export function splitMediaUrls(mediaUrl: string | string[] | null | undefined): string[] {
  const list = Array.isArray(mediaUrl) ? mediaUrl : String(mediaUrl || '').split(',');
  return list.map((u) => String(u || '').trim()).filter(Boolean);
}

export function isVideoUrl(url: string | null | undefined): boolean {
  const u = String(url || '');
  return VIDEO_EXT.test(u) || /\/video\/upload\//.test(u) || /youtube\.com\/watch|youtu\.be\//.test(u);
}

/** Image représentant une vidéo, ou null si on ne sait pas la produire. */
export function videoThumbnail(url: string | null | undefined): string | null {
  const u = String(url || '');
  const yt = /youtube\.com\/watch\?(?:.*&)?v=([\w-]{6,})/.exec(u) || /youtu\.be\/([\w-]{6,})/.exec(u);
  if (yt) return `https://img.youtube.com/vi/${yt[1]}/hqdefault.jpg`;
  return null;
}

/** Vignette à afficher pour une liste de médias (règle ci-dessus). */
export function mediaCover(mediaUrl: string | string[] | null | undefined): string | null {
  const urls = splitMediaUrls(mediaUrl);
  const photo = urls.find((u) => !isVideoUrl(u));
  if (photo) return photo;
  for (const u of urls) {
    const thumb = videoThumbnail(u);
    if (thumb) return thumb;
  }
  return null;
}

/** Vignette d'UN média précis (photo telle quelle, vidéo → image de la vidéo). */
export function mediaThumbnail(url: string | null | undefined): string | null {
  if (!url) return null;
  return isVideoUrl(url) ? videoThumbnail(url) : url;
}

/**
 * Vidéo à afficher en aperçu quand il n'y a ni photo ni miniature YouTube :
 * le navigateur en montre une image (à 1 s) sans télécharger toute la vidéo.
 */
export function mediaPreviewVideo(mediaUrl: string | string[] | null | undefined): string | null {
  if (mediaCover(mediaUrl)) return null;
  const video = splitMediaUrls(mediaUrl).find((u) => isVideoUrl(u) && !/youtube\.com|youtu\.be/.test(u));
  return video ? `${video.split('#')[0]}#t=1` : null;
}
