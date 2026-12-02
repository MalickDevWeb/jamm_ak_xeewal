import { isVideoUrl, mediaCover, mediaPreviewVideo, mediaThumbnail } from './media-thumbnail';

describe('Vignette des médias', () => {
  const photo = 'https://res.cloudinary.com/x/image/upload/v1/a/photo1.jpg';
  const photo2 = 'https://res.cloudinary.com/x/image/upload/v1/a/photo2.png';
  const video = 'https://res.cloudinary.com/x/video/upload/v1/a/clip.mp4';
  const yt = 'https://www.youtube.com/watch?v=abcdefghijk';

  it('reconnaît les vidéos', () => {
    expect(isVideoUrl(video)).toBeTrue();
    expect(isVideoUrl(yt)).toBeTrue();
    expect(isVideoUrl(photo)).toBeFalse();
  });

  it('prend la 1re PHOTO, même si une vidéo est placée avant ou si l’activité est « Vidéo »', () => {
    expect(mediaCover(`${video}, ${photo}, ${photo2}`)).toBe(photo);
    expect(mediaCover([photo2, video])).toBe(photo2);
  });

  it('sans photo : miniature YouTube', () => {
    expect(mediaCover(yt)).toBe('https://img.youtube.com/vi/abcdefghijk/hqdefault.jpg');
  });

  it('sans photo ni YouTube : la vidéo sert d’aperçu (image à 1 s affichée par le navigateur)', () => {
    expect(mediaCover(video)).toBeNull();
    expect(mediaPreviewVideo(video)).toBe(`${video}#t=1`);
  });

  it('pas d’aperçu vidéo quand une photo existe', () => {
    expect(mediaPreviewVideo(`${video},${photo}`)).toBeNull();
  });

  it('aucun média : rien (l’écran affiche une icône)', () => {
    expect(mediaCover('')).toBeNull();
    expect(mediaPreviewVideo(null)).toBeNull();
  });

  it('vignette d’un média précis', () => {
    expect(mediaThumbnail(photo)).toBe(photo);
    expect(mediaThumbnail(video)).toBeNull();
  });
});
