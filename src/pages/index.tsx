import type { NextPage } from 'next';

import React from 'react';

import { Box, Flex, Heading, Text } from '@chakra-ui/react';

import { SEO } from '@src/components/SEO';
import { useTranslation } from '@src/hooks/useTranslation';

const Home: NextPage = () => {
  const { locale } = useTranslation();
  const portuguese = locale === 'pt-br';
  return (
    <Flex
      as="main"
      background="brand.background"
      width="100%"
      minHeight="calc(100vh - 8rem)"
      flexDirection="column"
      justifyContent="center"
      paddingX={'1rem'}
    >
      <SEO
        description={
          portuguese
            ? 'Criando software para a web'
            : 'Crafting software for the web'
        }
        image="https://us-west-2.graphassets.com/A2rVan5iKQwq5RAG15Bnqz/cm9vbbqxr1pjd07n088e0sk4d"
        url="/"
        type="website"
      />

      <Flex as="section" width="100%" flexDirection="column">
        <Heading
          as="h1"
          color="brand.primary"
          fontSize="5xl"
          fontWeight="bold"
          lineHeight={{ base: '1.33', md: '1.2' }}
        >
          João Bispo
        </Heading>
        <Box marginTop="1.5rem">
          <Text color="brand.primary" fontWeight={'bold'}>
            {portuguese
              ? 'Engenheiro de software sênior'
              : 'Senior Software Engineer'}
          </Text>
          <Text color="brand.secondary">
            {portuguese
              ? 'Criando software que melhora a vida das pessoas'
              : 'Crafting world-impact software that makes people’s lives better'}
          </Text>
        </Box>
      </Flex>
    </Flex>
  );
};

export default Home;
