import type { LinkIcon, ProjectStatus } from '@/lib/content/projects/constants';

export type { ProjectStatus };

export type ProjectLink = {
  // Ignored since the label became derived from the icon. Kept optional
  // because links saved before that still carry one in the database.
  label?: string;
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

// A neighbouring part, as the navigation at the end of a part shows it.
export type PartLink = {
  slug: string;
  title: string;
  partNumber: number | null;
};

// Where a part sits inside its series: the way back to the series and
// its neighbours in reading order. null neighbours mean first or last.
export type PartNavigation = {
  seriesSlug: string;
  seriesTitle: string;
  previous: PartLink | null;
  next: PartLink | null;
};

// A series as it appears on a tag page: only its parts that carry the tag.
export type TagSeriesGroup = {
  slug: string;
  title: string;
  parts: SeriesProjectEntry[];
};

// Everything a tag page shows: the readings that carry the tag, grouped
// by series, plus the standalone projects.
export type TagPage = {
  slug: string;
  name: string;
  readingCount: number;
  series: TagSeriesGroup[];
  standalone: Project[];
};
