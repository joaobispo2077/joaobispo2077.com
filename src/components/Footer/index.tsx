import { FunctionComponent } from 'react';

import { Box, HStack, Icon } from '@chakra-ui/react';

import { socialmedias } from './socialmedias';

export const Footer: FunctionComponent = () => {
  return (
    <Box
      as="footer"
      height="4rem"
      width="100%"
      maxWidth="800px"
      padding="1rem"
      display="flex"
      justifyContent={'space-between'}
      backgroundColor="brand.background"
    >
      <HStack
        width="100%"
        alignItems="center"
        justifyContent={'center'}
        gap=".75rem"
      >
        {socialmedias.map((socialmedia) => (
          <Box
            asChild
            key={socialmedia.name}
            display="grid"
            placeItems="center"
            w="44px"
            h="44px"
            color="brand.secondary"
            opacity={0.7}
            transition="opacity 0.2s ease-in-out"
            _hover={{ opacity: 1, color: socialmedia.color }}
            _focusVisible={{ opacity: 1 }}
          >
            <a
              aria-label={socialmedia.name}
              href={socialmedia.url}
              rel="noopener noreferrer"
              target="_blank"
            >
              <Icon
                aria-hidden="true"
                width="1.5rem"
                height="1.5rem"
                as={socialmedia.icon}
              />
            </a>
          </Box>
        ))}
      </HStack>
    </Box>
  );
};
