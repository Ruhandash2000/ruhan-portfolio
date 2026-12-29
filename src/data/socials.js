/* Single source of truth for Socials modal platforms (add real screenshots under public/images/socials/) */
import { safeHttpsUrl } from './githubSync.js';

export const SOCIAL_PLATFORMS = [
  {
    id: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/ruhandibyadash',
    visible: true,
    screenshot: null,
    screenshotAlt: "Ruhan's Instagram profile screenshot",
  },
  {
    id: 'facebook',
    label: 'Facebook',
    url: 'https://www.facebook.com/RuhanDibyaDash',
    visible: true,
    screenshot: null,
    screenshotAlt: "Ruhan's Facebook profile screenshot",
  },
  {
    id: 'youtube',
    label: 'YouTube',
    url: 'https://www.youtube.com/@ruhandashdibya2163',
    visible: true,
    screenshot: null,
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
