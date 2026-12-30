import { useEffect, useState } from 'react';

import {
  Flex,
  Heading,
  Icon,
  IconButton,
  chakra,
  VisuallyHidden,
} from '@chakra-ui/react';
import { GetStaticPaths, GetStaticProps, NextPage } from 'next';
import { FiCalendar, FiShare2, FiClock } from 'react-icons/fi';
import { useRouter } from 'next/router';

import { useTranslation } from '@src/hooks/useTranslation';
import { formatDate, getRevalidateInDays } from '@src/utils/date';
import { ContentManagementClient } from '@src/services/ContentManagementClient';
import { PostDocument } from '@src/generated/graphql.blog';
import { ArticleReader } from '@src/components/ArticleReader';
import { prepareArticle, type Article } from '@src/utils/prepareArticle';
import { SEO } from '@src/components/SEO';
import { Tags } from '@src/components/Tags';
import { parseLocaleToGraphCmsLocale } from '@src/utils/parseLocale';
import { articleAlternateLocales } from '@src/utils/articleAlternateLocales';
import { getSiteLocale, type SiteLocale } from '@src/utils/siteDiscovery';
import { ShareSocialMediaModal } from '@src/components/ShareSocialMedia';
import { logger } from '@src/utils/logger';
import {
  hasFrontmatterBlock,
  looksLikeMarkdown,
  normalizeCmsHtmlToText,
  parsePostMarkdown,
} from '@src/utils/postMarkdownParser';

export type PostPageProps = {
  title: string;
  tags: string[];
  publishedAt: string;
  coverImage: string;
  article: Article;
  description: string;
  alternateLocales: readonly SiteLocale[];
};

const stripHtml = (html: string) => html.replace(/<[^>]*>/g, '');
const hasHtmlTags = (content: string) => /<[^>]+>/.test(content);
const stripRenderedFrontmatterFromHtml = (html: string) => {
  const renderedFrontmatterRegex =
    /^\s*<p>\s*---\s*<\/p>[\s\S]*?<p>\s*---\s*<\/p>\s*/i;
  return html.replace(renderedFrontmatterRegex, '');
};

const PostPage: NextPage<PostPageProps> = ({
  title,
  tags,
  publishedAt,
  coverImage,
  article,
  description,
  alternateLocales,
}) => {
  const { slug } = useRouter().query;

  const { locale, blogTranslation, socialMediaSharingArticleTranslation } =
    useTranslation();
  const [readingProgress, setReadingProgress] = useState(0);
  const [shareUrl, setShareUrl] = useState('');

  const canonicalPath = '/blog/posts/' + encodeURIComponent(String(slug));

  const readTime = article.minutes;
  useEffect(() => {
    function progressReading() {
      const root = document.documentElement;
      const available = root.scrollHeight - root.clientHeight;
      const percent = available > 0 ? (root.scrollTop / available) * 100 : 0;
      setReadingProgress(Math.round(Math.min(100, Math.max(0, percent))));
    }
    const frame = requestAnimationFrame(progressReading);
    window.addEventListener('scroll', progressReading, { passive: true });
    window.addEventListener('resize', progressReading);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', progressReading);
      window.removeEventListener('resize', progressReading);
    };
  }, [canonicalPath]);

  return (
    <Flex
      as="main"
      background="brand.background"
      width="100%"
      minHeight="calc(100vh - 8rem)"
      flexDirection="column"
      paddingTop={[4, 8]}
      paddingX="clamp(1rem, 20vw - 3rem, 1.75rem)"
    >
      <SEO
        title={title}
        description={description}
        image={coverImage}
        url={canonicalPath}
        publishedTime={publishedAt}
        modifiedTime={publishedAt}
        type="article"
        alternateLocales={alternateLocales}
      />
      <Flex
        role="progressbar"
        aria-label={blogTranslation.readingProgress}
        aria-valuenow={readingProgress}
        position="fixed"
        top="0"
        left="0"
        width={`${readingProgress}%`}
        height="0.25rem"
        bgImage="linear-gradient(to right, #0bc5ea, #805ad5)"
        zIndex="999"
      />
      <Heading
        as="h1"
        color="brand.primary"
        fontWeight={900}
        fontSize={['1.875rem', '2.25rem']}
        lineHeight={['1.33', '1.2']}
        overflowWrap="anywhere"
      >
        {title}
      </Heading>
      <Tags tags={tags} />
      <Flex gap={2} marginTop={'2rem'} justifyContent={'space-between'}>
        <Flex gap={[3, 8]} flexWrap="wrap">
          <Flex alignItems="center" gap={[2, 4]}>
            <Icon
              as={FiCalendar}
              w={6}
              h={6}
              color="brand.secondary"
              background="brand.background"
            />
            <chakra.time dateTime={publishedAt} color="brand.secondary">
              <VisuallyHidden>{blogTranslation.postedAt} </VisuallyHidden>
              {formatDate(new Date(publishedAt), locale)}
            </chakra.time>
          </Flex>
          <Flex alignItems="center" gap={[2, 4]}>
            <Icon
              as={FiClock}
              w={6}
              h={6}
              color="brand.secondary"
              background="brand.background"
            />
            <chakra.span color="brand.secondary">
              <VisuallyHidden>{blogTranslation.readingTime} </VisuallyHidden>
              {readTime} min
            </chakra.span>
          </Flex>
        </Flex>

        <Flex alignItems="center" gap={[2, 4]}>
          <IconButton
            aria-label={socialMediaSharingArticleTranslation.sharePost}
            color="brand.secondary"
            variant="plain"
            minW="44px"
            minH="44px"
            onClick={() => setShareUrl(window.location.href)}
            transition="all 0.2s"
            _hover={{ color: 'brand.yellow' }}
          >
            <FiShare2 size={24} />
          </IconButton>
          <ShareSocialMediaModal
            content={shareUrl}
            isOpen={Boolean(shareUrl)}
            onClose={() => setShareUrl('')}
          />
        </Flex>
      </Flex>
      <ArticleReader key={canonicalPath + locale} article={article} />
    </Flex>
  );
};

export const getStaticPaths: GetStaticPaths = () => {
  return {
    paths: [],
    fallback: 'blocking',
  };
};

export const getStaticProps: GetStaticProps<PostPageProps> = async (
  context,
) => {
  const { slug } = context.params || {};
  const locale = parseLocaleToGraphCmsLocale(context.locale);

  const postResult = await ContentManagementClient.query(PostDocument, {
    slug,
    locale,
  }).toPromise();

  if (postResult.error) {
    throw postResult.error;
  }

  if (!postResult.data?.post) {
    return { notFound: true, revalidate: 60 };
  }

  if (logger.isLevelEnabled('debug')) {
    const preview = (postResult.data?.post?.content?.html ?? '')
      .replace(/\s+/g, ' ')
      .slice(0, 800);
    logger.debug({
      event: 'blog-post-debug',
      slug,
      locale,
      title: postResult.data?.post?.title ?? null,
      contentPreview: preview,
    });
  }
  const post = postResult.data.post;
  const cmsContent = post.content?.html ?? '';
  const normalizedCmsText = normalizeCmsHtmlToText(cmsContent);
  const hasRawFrontmatter =
    hasFrontmatterBlock(cmsContent) || hasFrontmatterBlock(normalizedCmsText);
  const shouldParseMarkdown =
    hasRawFrontmatter ||
    (!hasHtmlTags(cmsContent) && looksLikeMarkdown(normalizedCmsText));
  const markdownV2FromCms =
    typeof cmsContent === 'string' && shouldParseMarkdown
      ? parsePostMarkdown(
          hasFrontmatterBlock(cmsContent) ? cmsContent : normalizedCmsText,
        )
      : null;

  const meta = markdownV2FromCms?.meta;
  const contentHtml =
    markdownV2FromCms?.html ?? stripRenderedFrontmatterFromHtml(cmsContent);
  const description =
    post.excerpt?.trim() || stripHtml(contentHtml).slice(0, 280).trim();

  const alternateLocales = await articleAlternateLocales(
    String(slug),
    getSiteLocale(context.locale),
  );
  return {
    props: {
      title: meta?.title ?? post.title ?? '',
      tags: meta?.tags ?? post.tags ?? [],
      publishedAt: new Date(
        meta?.date ?? post.date ?? new Date(),
      ).toISOString(),
      coverImage: post.seo?.image?.url ?? '/assets/icons/lightning.png',
      article: prepareArticle(contentHtml),
      description,
      alternateLocales,
    },
    revalidate: getRevalidateInDays(7),
  };
};

export default PostPage;
