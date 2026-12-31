// Closed value sets for projects. Plain constants (no Zod) so client
// components can import them without pulling the schema into the bundle.

export const PROJECT_STATUSES = [
  'completed',
  'in-progress',
  'paused',
  'archived',
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

// English names for the admin. The public site translates them through
// `projectStatus` in the message files.
export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  completed: 'Completed',
  'in-progress': 'In progress',
  paused: 'Paused',
  archived: 'Archived',
};

// Adding an icon: append it here, map it in case-study-hero.tsx (the
// compiler flags the missing entry) and add its text under `linkLabels`
// in both message files. No migration needed: Zod guards every write,
// the DB stores links as plain jsonb.
export const LINK_ICONS = ['github', 'globe', 'external-link'] as const;
export type LinkIcon = (typeof LINK_ICONS)[number];
// English names for the admin, the same the public site shows for each.
export const LINK_ICON_LABELS: Record<LinkIcon, string> = {
  github: 'GitHub',
  globe: 'Live site',
  'external-link': 'Link',
};
