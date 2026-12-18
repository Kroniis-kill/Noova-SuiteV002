import { ENTITY_COLORS } from '../theme/palette';

export const getRandomColor = (): string => {
  return ENTITY_COLORS[Math.floor(Math.random() * ENTITY_COLORS.length)];
};

export const getInitials = (name: string) => {
  if (!name) return 'RV';
  return name.substring(0, 2).toUpperCase();
};
