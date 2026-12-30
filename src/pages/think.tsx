import type { NextPage } from 'next';

import { Heading } from '@chakra-ui/react';

import { SEO } from '@src/components/SEO';
import { useTranslation } from '@src/hooks/useTranslation';

const ThinkPage: NextPage = () => {
  const { homeTranslation, locale } = useTranslation();
  const portuguese = locale === 'pt-br';

  return (
    <main>
      <SEO
        title={portuguese ? 'Reflexões' : 'Think'}
        description={
          portuguese
            ? 'Uma saudação de João Bispo'
            : 'A greeting from João Bispo'
        }
        url="/think"
      />
      <Heading as="h1" color="brand.primary" fontSize="lg">
        {homeTranslation.helloWorld}
      </Heading>
    </main>
  );
};

export default ThinkPage;
