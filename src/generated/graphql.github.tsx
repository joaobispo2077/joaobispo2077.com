import { gql } from 'urql';
import * as Urql from 'urql';
export type Omit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type ContribuitionsQueryVariables = Exact<{ [key: string]: never; }>;


export type ContribuitionsQuery = { viewer: { contributionsCollection: { earliestRestrictedContributionDate: string | null, latestRestrictedContributionDate: string | null, contributionCalendar: { colors: Array<string>, weeks: Array<{ firstDay: string, contributionDays: Array<{ date: string, weekday: number }> }> } } } };

export type RepositoriesQueryVariables = Exact<{
  cursor?: string | null | undefined;
}>;


export type RepositoriesQuery = { viewer: { login: string, name: string | null, repositories: { totalCount: number, edges: Array<{ cursor: string, node: { id: string, name: string, url: string, description: string | null, stargazerCount: number, createdAt: string, repositoryTopics: { nodes: Array<{ topic: { name: string } } | null> | null }, languages: { nodes: Array<{ name: string, color: string | null } | null> | null } | null } | null } | null> | null } } };

export type RepositoriesFromUserQueryVariables = Exact<{
  before?: string | null | undefined;
  login?: string | null | undefined;
}>;


export type RepositoriesFromUserQuery = { user: { repositories: { totalCount: number, edges: Array<{ cursor: string, node: { name: string, url: string, description: string | null, createdAt: string, homepageUrl: string | null, stargazerCount: number, repositoryTopics: { nodes: Array<{ topic: { name: string } } | null> | null }, languages: { edges: Array<{ node: { name: string, color: string | null } } | null> | null } | null } | null } | null> | null } } | null };


export const ContribuitionsDocument = gql`
    query Contribuitions {
  viewer {
    contributionsCollection {
      earliestRestrictedContributionDate
      latestRestrictedContributionDate
      contributionCalendar {
        colors
        weeks {
          contributionDays {
            date
            weekday
          }
          firstDay
        }
      }
    }
  }
}
    `;

export function useContribuitionsQuery(options?: Omit<Urql.UseQueryArgs<ContribuitionsQueryVariables>, 'query'>) {
  return Urql.useQuery<ContribuitionsQuery, ContribuitionsQueryVariables>({ query: ContribuitionsDocument, ...options });
};
export const RepositoriesDocument = gql`
    query Repositories($cursor: String) {
  viewer {
    login
    name
    repositories(
      last: 10
      privacy: PUBLIC
      orderBy: {field: STARGAZERS, direction: ASC}
      after: $cursor
    ) {
      totalCount
      edges {
        cursor
        node {
          id
          name
          url
          description
          stargazerCount
          createdAt
          repositoryTopics(last: 6) {
            nodes {
              topic {
                name
              }
            }
          }
          languages(orderBy: {field: SIZE, direction: ASC}, first: 5) {
            nodes {
              name
              color
            }
          }
        }
      }
    }
  }
}
    `;

export function useRepositoriesQuery(options?: Omit<Urql.UseQueryArgs<RepositoriesQueryVariables>, 'query'>) {
  return Urql.useQuery<RepositoriesQuery, RepositoriesQueryVariables>({ query: RepositoriesDocument, ...options });
};
export const RepositoriesFromUserDocument = gql`
    query RepositoriesFromUser($before: String, $login: String = "joaobispo2077") {
  user(login: $login) {
    repositories(
      last: 12
      orderBy: {field: STARGAZERS, direction: ASC}
      privacy: PUBLIC
      before: $before
    ) {
      totalCount
      edges {
        node {
          name
          url
          description
          createdAt
          homepageUrl
          stargazerCount
          repositoryTopics(last: 6) {
            nodes {
              topic {
                name
              }
            }
          }
          languages(first: 5, orderBy: {field: SIZE, direction: ASC}) {
            edges {
              node {
                name
                color
              }
            }
          }
        }
        cursor
      }
    }
  }
}
    `;

export function useRepositoriesFromUserQuery(options?: Omit<Urql.UseQueryArgs<RepositoriesFromUserQueryVariables>, 'query'>) {
  return Urql.useQuery<RepositoriesFromUserQuery, RepositoriesFromUserQueryVariables>({ query: RepositoriesFromUserDocument, ...options });
};