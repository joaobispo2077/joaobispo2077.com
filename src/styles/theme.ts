import { createSystem, defaultConfig } from '@chakra-ui/react';

export const brandColors = {
  yellow: '#ffff80',
  pink: '#ff80bf',
  purple: '#9580ff',
  red: '#ff9580',
  orange: '#ffca80',
  green: '#8aff80',
  cyan: '#80ffea',
  primary: '#f2f2f2',
  secondary: '#8f9ba8',
  background: '#08070b',
  hover: '#212024',
  command: 'rgba(255, 255, 255, 0.05)',
} as const;

const brand = Object.fromEntries(
  Object.entries(brandColors).map(([name, value]) => [name, { value }]),
);

const systemFont =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif';

export const theme = createSystem(defaultConfig, {
  globalCss: {
    body: {
      bg: 'brand.background',
      color: 'brand.primary',
      lineHeight: 1.5,
    },
  },
  theme: {
    tokens: {
      colors: { brand },
      fonts: {
        heading: { value: systemFont },
        body: { value: systemFont },
      },
    },
  },
});
