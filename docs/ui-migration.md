# UI migration

The lockfiles record a move from React and React DOM 18.2.0 to 19.3.1, Chakra UI 2.3.5 to 3.38.0 and Next.js 12.3.1 to 16.5.3. The site still uses the Pages Router. [TypeScript](../tsconfig.json) now uses the automatic JSX runtime (`react-jsx`).

## Component changes

| Area | Previous implementation | Current implementation |
| --- | --- | --- |
| [Theme](../src/styles/theme.ts) | `extendTheme`, `ChakraProvider theme`, `ColorModeScript` | `createSystem(defaultConfig, …)` wraps brand values in tokens. [The provider](../src/pages/_app.tsx) takes `value={theme}`. [The document](../src/pages/_document.tsx) sets the dark class directly. |
| [Typography](../src/pages/blog/posts/index.tsx) and [tags](../src/components/Tags/index.tsx) | Relied on more Chakra defaults, stack `spacing`, standalone `Tag` | Explicit system fonts, heading weights and responsive line heights. Stacks use `gap`. Tags use `Tag.Root` and `Tag.Label`. |
| [Navigation](../src/components/Navigation) | `passHref`, `MenuButton`, `MenuList`, Chakra icons | `asChild` composes a single Next.js link. Mobile uses `Menu.Root`, a portal and React Icons. [NavMobileItem](../src/components/Navigation/NavMobileItem.tsx) moves DOM focus to the highlighted link so keyboard users can follow the selection. |
| [Motion](../src/components/AnimatedBox/index.tsx) | `framer-motion` 6.5.1 and a custom prop filter | `motion/react` 15.0.3 supplies `motion.create(Box)` and `LayoutGroup`. The desktop underline follows the current route instead of retaining the last click. |
| [Sharing](../src/components/ShareSocialMedia/index.tsx) | `Modal`, `useToast`, horizontally scrolling desktop actions | Controlled `Dialog.Root` with `open` and `onOpenChange`, plus `createToaster` and `Toaster`. The action grid has three columns on small screens and four from `md`. |
| [Images](../src/components/Image/index.tsx) | Chakra wrapper with a prop allowlist | `Box asChild` styles `next/image` with automatic height. About uses `preload` and CSS `objectFit`. The Roadmap image can use the available width. |

[About](../src/pages/about.tsx) now returns page and job data directly from `getStaticProps` instead of reading the hydrated query cache. The server [sanitizes CMS HTML](../src/utils/sanitizeContent.ts) before serialization. [Scoped CSS](../src/styles/pages/about.styles.tsx) restores link underlines and list markers. Check the sanitizer allowlist when introducing new CMS markup.

## Visual checks on a production build

Compare English and Portuguese against the baseline at mobile and desktop widths, using the same browser and content.

- Reload around the 576 px navigation breakpoint. Watch for a layout jump during hydration, duplicate underlines, or focus loss after Escape.
- Compare heading gradients and wrapping, tag spacing, the square About portrait (400 px on desktop and fluid up to 400 px above the mobile biography), Roadmap overflow and the [footer’s 44 px link targets](../src/components/Footer/index.tsx).
- On a short viewport, check that all share links remain reachable. Test clipboard success and denial, then confirm Escape restores focus to the share button.

The [browser scenarios](../cypress/e2e/quality) cover navigation, content and sharing. Component snapshots alone cannot establish visual parity.

## About portrait and missing pages

Next Image now styles the image element directly. The shared 120 px cap that suits small avatars combined with flex stretching to crop the portrait. About overrides the cap locally and preserves the square aspect ratio. Verify the desktop and 390 px layouts in both languages.

The localized 404 keeps the header and footer, returns an actual HTTP 404 and stays out of search results. The approved full-page sky sits inside the shell behind the transparent header and footer. Only the 404 page requests the sky, Sun, planets and Marvin. The planet positions follow a clockwise arc with square-root spacing based on [mean solar distances](https://nssdc.gsfc.nasa.gov/planetary/factsheet/). Sizes are illustrative.

The page serves pre-encoded WebPs directly. Below 950 CSS pixels it loads the mobile set (57,962 bytes), otherwise the desktop set (153,700 bytes). Check that only one set loads per fresh visit. The artwork is decorative and the localized error message remains real text. Test both keyboard recovery links, including the current locale, on mobile and desktop.

### 404 image priority

Marvin was the Largest Contentful Paint (LCP) element in all 36 local production-build baseline runs. Keep it eager with `fetchPriority="high"` and leave the other images at browser defaults. Don't preload a fixed desktop URL across both layouts.

In a separate experiment, the same static page was served with three variations of the image priority hints. Seven cold Chrome 159 runs per variant and viewport used 5 Mbps down, 40 ms simulated latency, DPR 1 and no CPU throttling. The table reports median LCP in milliseconds. These are local comparisons, not field measurements.

| Viewport | Default | High on Marvin | High on Marvin, low on Sun and planets |
| --- | ---: | ---: | ---: |
| 390 x 844 | 544 | 284 | 460 |
| 1440 x 900 | 776 | 624 | 696 |

Check the HTML and network waterfall after a framework upgrade. Only Marvin should have high image priority. Keep recovery links usable even if the artwork fails.

### Moon and star detail on the 404

The Moon is a CSS pseudo-element attached to Earth's picture. Its diameter is 27.3% of the picture width. The distance is compressed for legibility. The scene still uses 11 image requests, including one sky.

Four small gradients vary the brightness of existing stars with opacity alone. The star positions are percentages of the source artwork. Keep the overlay aligned with the desktop cover crop, the mobile stretch and the center tile on tablets when changing the sky files. Check 509/510 px and 949/950 px. With reduced motion or forced colors enabled, the star field is static.
