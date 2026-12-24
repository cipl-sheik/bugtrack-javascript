/*
 * This file is a template for the code which will be substituted when our webpack loader handles non-API files in the
 * `pages/` directory.
 *
 * We use `__BUGTRACK_WRAPPING_TARGET_FILE__` as a placeholder for the path to the file being wrapped. Because it's not a real package,
 * this causes both TS and ESLint to complain, hence the pragma comments below.
 */

// @ts-expect-error See above
import * as wrapee from '__BUGTRACK_WRAPPING_TARGET_FILE__';
import * as BugTrack from '@bugtrack/nextjs';
import type { GetServerSideProps, GetStaticProps, NextPage as NextPageComponent } from 'next';

type NextPageModule = {
  default?: { getInitialProps?: NextPageComponent['getInitialProps'] };
  getStaticProps?: GetStaticProps;
  getServerSideProps?: GetServerSideProps;
};

const userPageModule = wrapee as NextPageModule;

const pageComponent = userPageModule ? userPageModule.default : undefined;

const origGetInitialProps = pageComponent ? pageComponent.getInitialProps : undefined;
const origGetStaticProps = userPageModule ? userPageModule.getStaticProps : undefined;
const origGetServerSideProps = userPageModule ? userPageModule.getServerSideProps : undefined;

// Rollup will aggressively tree-shake what it perceives to be unused properties
// on objects. Because the key that's used to index into this object (__ROUTE__)
// is replaced during bundling, Rollup can't see that these properties are in fact
// used. Using `Object.freeze` signals to Rollup that it should not tree-shake
// this object.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const getInitialPropsWrappers: Record<string, any> = Object.freeze({
  '/_app': BugTrack.wrapAppGetInitialPropsWithBugTrack,
  '/_document': BugTrack.wrapDocumentGetInitialPropsWithBugTrack,
  '/_error': BugTrack.wrapErrorGetInitialPropsWithBugTrack,
});

const getInitialPropsWrapper = getInitialPropsWrappers['__ROUTE__'] || BugTrack.wrapGetInitialPropsWithBugTrack;

if (pageComponent && typeof origGetInitialProps === 'function') {
  pageComponent.getInitialProps = getInitialPropsWrapper(origGetInitialProps) as NextPageComponent['getInitialProps'];
}

export const getStaticProps =
  typeof origGetStaticProps === 'function'
    ? BugTrack.wrapGetStaticPropsWithBugTrack(origGetStaticProps, '__ROUTE__')
    : undefined;
export const getServerSideProps =
  typeof origGetServerSideProps === 'function'
    ? BugTrack.wrapGetServerSidePropsWithBugTrack(origGetServerSideProps, '__ROUTE__')
    : undefined;

export default pageComponent ? BugTrack.wrapPageComponentWithBugTrack(pageComponent) : pageComponent;

// Re-export anything exported by the page module we're wrapping. When processing this code, Rollup is smart enough to
// not include anything whose name matches something we've explicitly exported above.
// @ts-expect-error See above
export * from '__BUGTRACK_WRAPPING_TARGET_FILE__';
