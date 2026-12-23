import type { LinkIcon, ProjectStatus } from '@/lib/content/projects/constants';

export type { ProjectStatus };

export type ProjectLink = {
  label: string;
  url: string;
  icon?: LinkIcon;
};

export type ProjectMeta = {
  slug: string;
  cover: string;
  tags: string[];
  status: ProjectStatus;
  startYear: number;
  endYear?: number;
  links?: ProjectLink[];
};

export type ProjectTranslation = {
  title: string;
  category: string;
  description: string;
  // What this project or part introduced, in the reader's locale.
  // Empty for most standalone projects.
  partTags: string[];
};

export type Project = ProjectMeta & ProjectTranslation;

export type Series = {
  slug: string;
  tags: string[];
  title: string;
  description: string;
  partCount: number;
  startYear: number;
};

export type SeriesDetail = {
  slug: string;
  tags: string[];
  title: string;
  description: string;
  projects: SeriesProjectEntry[];
};

export type SeriesProjectEntry = {
  project: Project;
  partNumber: number | null;
};
