// Keys for values kept in sessionStorage. Centralized so a typo becomes
// a TypeScript error instead of a silent mismatch between writer and reader.
export const HEADING_INDEX = 'heading-index';

// Locale the user is reading in this tab: the one of the last page reached
// by a normal navigation (link, typed URL, reload or the locale switcher).
export const TAB_LOCALE = 'tab-locale';

// Unsaved changes of the project form in this tab, one draft per project.
// New entries get one per series, so two of them don't mix.
export const projectDraftKey = (id: string) => `project-draft:${id}`;

// The same for the series form.
export const seriesDraftKey = (id: string) => `series-draft:${id}`;
