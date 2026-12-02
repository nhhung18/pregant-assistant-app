import type { AppTab, ToolsOpenSubView } from './store/usePregnancyStore';

export type DirectToolId = Exclude<ToolsOpenSubView, null | 'qr_connect'>;

export const TAB_PATHS: Record<AppTab, string> = {
  home: '/home',
  appointments: '/appointments',
  discover: '/discover',
  tools: '/tools',
  journal: '/journal',
  profile: '/profile',
  settings: '/settings',
  notifications: '/notifications',
};

const TOOL_TO_SLUG: Record<DirectToolId, string> = {
  kick_counter: 'kick-counter',
  weight: 'weight',
  vitamins: 'vitamins',
  home_bp: 'home-bp',
  water: 'water',
  dating: 'dating',
  ogtt: 'ogtt',
  preeclampsia: 'preeclampsia',
  contraction_timer: 'contraction-timer',
  hospital_bag: 'hospital-bag',
  doctor_questions: 'doctor-questions',
  exercises: 'exercises',
  podcast_music: 'podcast-music',
  baby_names: 'baby-names',
};

const SLUG_TO_TOOL: Record<string, DirectToolId> = Object.fromEntries(
  Object.entries(TOOL_TO_SLUG).map(([k, v]) => [v, k as DirectToolId])
) as Record<string, DirectToolId>;

export function getToolPath(toolId: DirectToolId): string {
  return `/tools/${TOOL_TO_SLUG[toolId]}`;
}

export function parseToolSlug(slug: string | undefined): DirectToolId | null {
  if (!slug) return null;
  if (slug in SLUG_TO_TOOL) return SLUG_TO_TOOL[slug];
  // Also accept underscore format if navigated directly
  const normalized = slug.replace(/_/g, '-');
  return SLUG_TO_TOOL[normalized] ?? null;
}

export function getArticlePath(articleId: string): string {
  return `/articles/${encodeURIComponent(articleId)}`;
}

export function getTabFromPathname(pathname: string): AppTab {
  if (pathname.startsWith('/appointments')) return 'appointments';
  if (pathname.startsWith('/discover') || pathname.startsWith('/articles')) return 'discover';
  if (pathname.startsWith('/tools')) return 'tools';
  if (pathname.startsWith('/journal')) return 'journal';
  if (pathname.startsWith('/profile')) return 'profile';
  if (pathname.startsWith('/settings')) return 'settings';
  if (pathname.startsWith('/notifications')) return 'notifications';
  return 'home';
}
