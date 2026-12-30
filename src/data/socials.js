/* Single source of truth for Socials modal platforms (visitor-view captures only under public/images/socials/) */
import { safeHttpsUrl } from './githubSync.js';

export const SOCIAL_PLATFORMS = [
  {
    id: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/ruhandibyadash',
    visible: true,
    // Cleared until a clean visitor-view capture is provided (previous capture showed Edit profile / Ad tools / Insights)
    screenshot: null,
    screenshotAlt: "Ruhan's Instagram profile screenshot",
  },
  {
    id: 'facebook',
    label: 'Facebook',
    url: 'https://www.facebook.com/RuhanDibyaDash',
    visible: true,
    // Single consistent visitor-view capture across both themes (facebooknew.png/facebook-dark showed "Exit view as" owner banner)
    screenshot: {
      src: '/images/socials/facebook.jpg',
      webp: '/images/socials/facebook.webp',
      width: 115,
      height: 2000,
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
