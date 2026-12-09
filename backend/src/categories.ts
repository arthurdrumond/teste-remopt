export const CATEGORIES = ['graos', 'bebidas', 'matinais', 'padaria', 'mercearia'] as const;

export type Category = (typeof CATEGORIES)[number];
