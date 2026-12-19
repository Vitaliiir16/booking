export const SECTION_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const;
export type SectionLevel = (typeof SECTION_LEVELS)[number];

export const AGE_CATEGORIES = ['KIDS', 'TEENS', 'ADULTS', 'SENIORS'] as const;
export type AgeCategory = (typeof AGE_CATEGORIES)[number];
