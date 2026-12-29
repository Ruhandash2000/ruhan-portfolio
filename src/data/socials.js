/* Single source of truth for Socials modal platforms (real profile screenshots under public/images/socials/) */
import { safeHttpsUrl } from './githubSync.js';

export const SOCIAL_PLATFORMS = [
  {
    id: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/ruhandibyadash',
    visible: true,
    screenshot: {
      src: '/images/socials/instagram.jpg',
      webp: '/images/socials/instagram.webp',
      width: 320,
      height: 2000,
    },
    screenshotAlt: "Ruhan's Instagram profile screenshot",
  },
  {
    id: 'facebook',
    label: 'Facebook',
    url: 'https://www.facebook.com/RuhanDibyaDash',
    visible: true,
    screenshot: {
      light: {
        src: '/images/socials/facebook.jpg',
        webp: '/images/socials/facebook.webp',
        width: 115,
        height: 2000,
      },
      dark: {
        src: '/images/socials/facebooknew.png',
        webp: '/images/socials/facebook-dark.webp',
        width: 374,
        height: 6879,
      },
    },
    screenshotAlt: "Ruhan's Facebook profile screenshot",
  },
  {
    id: 'youtube',
    label: 'YouTube',
    url: 'https://www.youtube.com/@ruhandashdibya2163',
    visible: true,
    screenshot: {
      src: '/images/socials/youtube.jpg',
      webp: '/images/socials/youtube.webp',
      width: 353,
      height: 1828,
    },
    screenshotAlt: "Ruhan's YouTube channel screenshot",
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    url: '',
    visible: false,
    screenshot: null,
    screenshotAlt: "Ruhan's LinkedIn profile screenshot",
  },
];

export const VISIBLE_SOCIALS = SOCIAL_PLATFORMS.filter(
  (platform) => platform.visible && Boolean(safeHttpsUrl(platform.url)),
);

export function getSocialById(id) {
  return VISIBLE_SOCIALS.find((platform) => platform.id === id) || null;
}
