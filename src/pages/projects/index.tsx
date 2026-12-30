import type { GetStaticProps, NextPage } from 'next';

import { Flex, Heading } from '@chakra-ui/react';

import { SEO } from '@src/components/SEO';
import { useTranslation } from '@src/hooks/useTranslation';
import { GithubClient } from '@src/services/GithubClient';
import { RepositoriesDocument } from '@src/generated/graphql.github';

type ProjectsProps = {
  repositoryTotalCount: number | null;
};

const ProjectsPage: NextPage<ProjectsProps> = ({ repositoryTotalCount }) => {
  const { homeTranslation, locale } = useTranslation();
  const portuguese = locale === 'pt-br';
  const repositoryLabel = portuguese
    ? 'Quantidade total de repositórios'
    : 'Total public repositories';
  const unavailable = portuguese ? 'indisponível' : 'unavailable';

  return (
    <Flex
      as="main"
      background="brand.background"
      color="brand.primary"
      width="100%"
      minHeight="calc(100vh - 8rem)"
      flexDirection="column"
      paddingTop={[4, 16]}
      paddingX={'1rem'}
    >
      <SEO
        title={portuguese ? 'Projetos' : 'Projects'}
        description={
          portuguese
            ? 'Repositórios públicos de João Bispo'
            : 'João Bispo’s public repositories'
        }
        url="/projects"
      />
      <Flex as="section" flexDirection="column" marginTop="1.5rem">
        <Heading
          as="h1"
          fontSize={{ base: '3xl', md: '4xl' }}
          fontWeight="bold"
          lineHeight="shorter"
        >
          {repositoryLabel}: {repositoryTotalCount ?? unavailable}
        </Heading>
        {homeTranslation.helloWorld}
      </Flex>
    </Flex>
  );
};

export const getStaticProps: GetStaticProps<ProjectsProps> = async () => {
  const result = await GithubClient.query(RepositoriesDocument, {}).toPromise();
  return {
    props: {
      repositoryTotalCount:
        result.data?.viewer?.repositories.totalCount ?? null,
    },
  };
};

export default ProjectsPage;
