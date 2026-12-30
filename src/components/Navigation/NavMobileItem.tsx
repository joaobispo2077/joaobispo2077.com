import { FunctionComponent, ReactNode, useEffect, useRef } from 'react';

import { Menu, useMenuContext } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useRouter } from 'next/router';

type NavMobileItemProps = {
  href: string;
  children: ReactNode;
};

export const NavMobileItem: FunctionComponent<NavMobileItemProps> = ({
  href,
  children,
}) => {
  const { asPath, locale } = useRouter();
  const isCurrent = asPath === href;
  const link = useRef<HTMLAnchorElement>(null);
  const { highlightedValue } = useMenuContext();

  // Chakra 3 uses aria-activedescendant. Keep the actual link focused as well.
  useEffect(() => {
    if (highlightedValue === href) link.current?.focus({ preventScroll: true });
  }, [highlightedValue, href]);

  return (
    <Menu.Item
      value={href}
      asChild
      color={isCurrent ? 'brand.primary' : 'brand.secondary'}
      background={isCurrent ? 'brand.hover' : undefined}
      _hover={{ background: 'brand.hover' }}
      _highlighted={{ background: 'brand.hover', color: 'brand.primary' }}
      fontSize="md"
      minH="44px"
    >
      <NextLink
        ref={link}
        tabIndex={-1}
        href={href}
        locale={locale}
        aria-current={isCurrent ? 'page' : undefined}
      >
        {children}
      </NextLink>
    </Menu.Item>
  );
};
