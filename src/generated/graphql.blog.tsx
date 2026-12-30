import { gql } from 'urql';
import * as Urql from 'urql';
export type Omit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** Locale system enumeration */
export enum Locale {
  /** System locale */
  En = 'en',
  PtBr = 'pt_BR'
}

export type PageQueryVariables = Exact<{
  slug?: string | null | undefined;
  locale: Locale;
}>;


export type PageQuery = { page: { id: string, title: string, content: { html: string }, seo: { description: string | null, title: string | null } | null } | null };

export type GetPageWithJobsQueryVariables = Exact<{
  slug?: string | null | undefined;
  locale: Locale;
}>;


export type GetPageWithJobsQuery = { page: { id: string, title: string, content: { html: string }, seo: { description: string | null, title: string | null, image: { url: string } | null } | null } | null, jobs: Array<{ company: string, contract: string | null, location: string | null, role: string, startedAt: string, endedAt: string | null, website: string | null }> };

export type GetPageWithTasksByStatusQueryVariables = Exact<{
  slug?: string | null | undefined;
  locale: Locale;
}>;


export type GetPageWithTasksByStatusQuery = { taskStatuses: Array<{ id: string, title: string | null, done: boolean | null, tasks: Array<{ content: string | null, labels: Array<string>, id: string }> }>, page: { id: string, title: string, subtitle: string | null, seo: { description: string | null, title: string | null, image: { url: string } | null } | null } | null };

export type PostQueryVariables = Exact<{
  slug?: string | null | undefined;
  locale: Locale;
}>;


export type PostQuery = { post: { title: string, excerpt: string | null, publishedAt: string | null, date: string, tags: Array<string>, seo: { title: string | null, description: string | null, image: { url: string } | null } | null, coverImage: { coverImagePost: Array<{ coverImage: { url: string } | null }> } | null, content: { html: string } } | null };

export type PostsQueryVariables = Exact<{
  locale: Locale;
}>;


export type PostsQuery = { posts: Array<{ title: string, slug: string, excerpt: string | null, publishedAt: string | null, date: string, tags: Array<string>, coverImage: { url: string } | null, author: { name: string, picture: { url: string } | null } | null }> };


export const PageDocument = gql`
    query Page($slug: String, $locale: Locale!) {
  page(where: {slug: $slug}, locales: [$locale]) {
    id
    title
    content {
      html
    }
    seo {
      description
      title
    }
  }
}
    `;

export function usePageQuery(options: Omit<Urql.UseQueryArgs<PageQueryVariables>, 'query'>) {
  return Urql.useQuery<PageQuery, PageQueryVariables>({ query: PageDocument, ...options });
};
export const GetPageWithJobsDocument = gql`
    query GetPageWithJobs($slug: String, $locale: Locale!) {
  page(where: {slug: $slug}, locales: [$locale]) {
    id
    title
    content {
      html
    }
    seo {
      description
      title
      image {
        url(transformation: {image: {resize: {height: 300, width: 300}}})
      }
    }
  }
  jobs(orderBy: startedAt_DESC) {
    company
    contract
    location
    role
    startedAt
    endedAt
    website
  }
}
    `;

export function useGetPageWithJobsQuery(options: Omit<Urql.UseQueryArgs<GetPageWithJobsQueryVariables>, 'query'>) {
  return Urql.useQuery<GetPageWithJobsQuery, GetPageWithJobsQueryVariables>({ query: GetPageWithJobsDocument, ...options });
};
export const GetPageWithTasksByStatusDocument = gql`
    query GetPageWithTasksByStatus($slug: String, $locale: Locale!) {
  taskStatuses(locales: [$locale], orderBy: createdAt_DESC) {
    id
    title
    done
    tasks(orderBy: updatedAt_DESC, locales: [$locale], where: {isActive: true}) {
      content
      labels
      id
    }
  }
  page(where: {slug: $slug}, locales: [$locale]) {
    id
    title
    subtitle
    seo {
      description
      title
      image {
        url(transformation: {image: {resize: {height: 300, width: 300}}})
      }
    }
  }
}
    `;

export function useGetPageWithTasksByStatusQuery(options: Omit<Urql.UseQueryArgs<GetPageWithTasksByStatusQueryVariables>, 'query'>) {
  return Urql.useQuery<GetPageWithTasksByStatusQuery, GetPageWithTasksByStatusQueryVariables>({ query: GetPageWithTasksByStatusDocument, ...options });
};
export const PostDocument = gql`
    query Post($slug: String, $locale: Locale!) {
  post(where: {slug: $slug}, locales: [$locale]) {
    title
    excerpt
    publishedAt
    date
    tags
    seo {
      image {
        url
      }
      title
      description
    }
    coverImage {
      coverImagePost {
        coverImage {
          url
        }
      }
    }
    content {
      html
    }
  }
}
    `;

export function usePostQuery(options: Omit<Urql.UseQueryArgs<PostQueryVariables>, 'query'>) {
  return Urql.useQuery<PostQuery, PostQueryVariables>({ query: PostDocument, ...options });
};
export const PostsDocument = gql`
    query Posts($locale: Locale!) {
  posts(orderBy: date_DESC, locales: [$locale]) {
    title
    slug
    excerpt
    publishedAt
    date
    tags
    coverImage {
      url(transformation: {image: {resize: {width: 400}}})
    }
    author {
      name
      picture {
        url(transformation: {image: {resize: {height: 40, width: 40, fit: crop}}})
      }
    }
  }
}
    `;

export function usePostsQuery(options: Omit<Urql.UseQueryArgs<PostsQueryVariables>, 'query'>) {
  return Urql.useQuery<PostsQuery, PostsQueryVariables>({ query: PostsDocument, ...options });
};