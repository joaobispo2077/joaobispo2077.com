import { FunctionComponent, ReactNode } from 'react';

import { Link, Text, TextProps } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useRouter } from 'next/router';

import { AnimatedUnderline } from '../AnimatedUnderline';

type MenuItemProps = TextProps & {
  href: string;
  children: ReactNode;
};

export const MenuItem: FunctionComponent<MenuItemProps> = ({
  children,
  href = '/',
  ...rest
}) => {
  const { asPath } = useRouter();

  const isActive = href === asPath;
  const color = isActive ? 'brand.primary' : 'brand.secondary';

  return (
    <Text as="li" display="block" {...rest} position="relative">
      <Link
        asChild
        aria-current={isActive ? 'page' : undefined}
        color={color}
        _hover={{
          color: 'brand.primary',
          textDecoration: 'underline',
        }}
      >
        <NextLink href={href}>{children}</NextLink>
      </Link>
      {isActive && <AnimatedUnderline />}
    </Text>
  );
};
