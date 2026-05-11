export const STYLE_CATEGORIES = [
  'All styles',
  'Ankara',
  'Bridal',
  'Kente',
  'Corporate',
  'Traditional',
  'Casual',
  'Maternity',
];

export function isAllStyles(category) {
  return !category || category === 'All styles';
}
