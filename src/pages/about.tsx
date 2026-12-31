import type { GetStaticProps, NextPage } from 'next';

import { Box, Flex, Heading, Text, VStack } from '@chakra-ui/react';

import { useTranslation } from '@src/hooks/useTranslation';
import { generateTextLinearGradient } from '@src/utils/generateGradient';
import { SEO } from '@src/components/SEO';
import { Image } from '@src/components/Image';
import {
  formatDate,
  getMonthsDifferenceFromDates,
  getRevalidateInDays,
  getYearsDifferenceFromDates,
} from '@src/utils/date';
import { Job } from '@src/components/Job';
import { sanitizeContent } from '@src/utils/sanitizeContent';
import { ContentManagementClient } from '@src/services/ContentManagementClient';
import { parseLocaleToGraphCmsLocale } from '@src/utils/parseLocale';
import {
  GetPageWithJobsDocument,
  type GetPageWithJobsQuery,
} from '@src/generated/graphql.blog';
import { AboutDescriptionStyles } from '@src/styles/pages/about.styles';
import { getEducationSchemaByLocale } from '@src/@data/about/education';
import { Course } from '@src/components/Course';

const PAGE_SLUG = 'about';

const AboutPage: NextPage<GetPageWithJobsQuery> = ({ jobs, page }) => {
  const { aboutTranslation, locale } = useTranslation();

  const parsedJobs = jobs.map((job) => {
    const yearsDifference = getYearsDifferenceFromDates(
      job.startedAt,
      job.endedAt,
    );
    const monthsDifference =
      getMonthsDifferenceFromDates(job.startedAt, job.endedAt) -
      yearsDifference * 12;
    const hasMonths = monthsDifference > 0;
    const hasYears = yearsDifference > 0;
    const yearsExperience = `${yearsDifference} ${aboutTranslation.years}`;
    const monthsExperience = hasMonths
      ? `${monthsDifference} ${aboutTranslation.months}`
      : '';
    const time =
      yearsDifference > 0
        ? `${yearsExperience} ${monthsExperience}`
        : `${
            hasYears || hasMonths
              ? monthsExperience
              : aboutTranslation.lessThanAMonth
          }`;
    return {
      ...job,
      startedAt: formatDate(new Date(job.startedAt), locale, {
        year: 'numeric',
        month: 'short',
        day: undefined,
      }),
      endedAt: job.endedAt
        ? formatDate(new Date(job.endedAt), locale, {
            year: 'numeric',
            month: 'short',
            day: undefined,
          })
        : aboutTranslation.current,
      time,
    };
  });

  const formation = getEducationSchemaByLocale(locale);

  return (
    <Flex
      as="main"
      background="brand.background"
      width="100%"
      minHeight="calc(100vh - 8rem)"
      flexDirection="column"
      paddingTop={[4, 8]}
      paddingX={'1rem'}
    >
      <SEO
        title={page?.seo?.title ?? aboutTranslation.seoTitle}
        description={page?.seo?.description ?? aboutTranslation.seoDescription}
        image={page?.seo?.image?.url ?? ''}
        url="/about"
      />
      <Flex width="100%" minHeight="4rem" justifyContent="flex-start">
        <Heading
          as="h1"
          fontSize={locale === 'pt-br' ? 'clamp(1.75rem, 10vw, 3rem)' : '5xl'}
          fontWeight="bold"
          lineHeight={{ base: '1.33', md: '1.2' }}
          color="brand.primary"
          {...generateTextLinearGradient('cyan', 'purple')}
          whiteSpace="pre-wrap"
          wordBreak={'break-word'}
        >
          {page?.title ?? aboutTranslation.title}
        </Heading>
      </Flex>
      <Flex as="section" flexDirection="column" marginTop="1.5rem">
        <Flex
          as="section"
          flexDirection={{ base: 'column-reverse', md: 'row' }}
          alignItems={{ base: 'center', md: 'flex-start' }}
          gap={{ base: '1rem', md: '2rem' }}
        >
          <Box
            width="100%"
            minWidth={0}
            flex={{ md: 1 }}
            color="brand.secondary"
            fontSize="medium"
            dangerouslySetInnerHTML={{
              __html: page?.content.html ?? aboutTranslation.fallbackContent,
            }}
            css={AboutDescriptionStyles}
          />

          <Image
            preload
            src="https://github.com/joaobispo2077.png"
            alt="João Bispo - Senior Software Engineer"
            title="João Bispo - Senior Software Engineer"
            width={400}
            height={400}
            style={{ objectFit: 'cover' }}
            borderRadius={8}
            maxWidth="100%"
            flexShrink={0}
          />
        </Flex>
        <Text
          as="p"
          fontSize="xl"
          color="brand.primary"
          fontWeight="bold"
          marginY={['1rem', '1rem', '2rem', '2rem']}
        >
          {aboutTranslation.seeAllJobs}
        </Text>
        <VStack as="ul" gap="1.5rem">
          {parsedJobs.map((job) => (
            <Job key={job.startedAt} {...job} />
          ))}
        </VStack>
        <Text
          as="p"
          fontSize="xl"
          color="brand.primary"
          fontWeight="bold"
          marginY={['1rem', '1rem', '2rem', '2rem']}
        >
          {formation.title}
        </Text>
        <VStack as="ul" gap="1.5rem">
          {formation.educations.map((education) => (
            <Course key={education.startedAt} {...education} />
          ))}
        </VStack>
      </Flex>
    </Flex>
  );
};

export const getStaticProps: GetStaticProps<GetPageWithJobsQuery> = async (
  context,
) => {
  const locale = parseLocaleToGraphCmsLocale(context.locale);
  const { data } = await ContentManagementClient.query<GetPageWithJobsQuery>(
    GetPageWithJobsDocument,
    { slug: PAGE_SLUG, locale },
  ).toPromise();
  const page = data?.page;
  return {
    props: {
      page: page
        ? { ...page, content: { html: sanitizeContent(page.content.html) } }
        : null,
      jobs: data?.jobs ?? [],
    },
    revalidate: getRevalidateInDays(7),
  };
};

export default AboutPage;
