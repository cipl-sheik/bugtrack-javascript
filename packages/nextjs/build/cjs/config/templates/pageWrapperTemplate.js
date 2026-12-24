import * as wrapee from "__BUGTRACK_WRAPPING_TARGET_FILE__";
import * as BugTrack from "@bugtrack/nextjs";
export * from "__BUGTRACK_WRAPPING_TARGET_FILE__";
// src/config/templates/pageWrapperTemplate.ts
const userPageModule = wrapee;
const pageComponent = userPageModule ? userPageModule.default : void 0;
const origGetInitialProps = pageComponent ? pageComponent.getInitialProps : void 0;
const origGetStaticProps = userPageModule ? userPageModule.getStaticProps : void 0;
const origGetServerSideProps = userPageModule ? userPageModule.getServerSideProps : void 0;
const getInitialPropsWrapper = Object.freeze({
	"/_app": BugTrack.wrapAppGetInitialPropsWithBugTrack,
	"/_document": BugTrack.wrapDocumentGetInitialPropsWithBugTrack,
	"/_error": BugTrack.wrapErrorGetInitialPropsWithBugTrack
})["__ROUTE__"] || BugTrack.wrapGetInitialPropsWithBugTrack;
if (pageComponent && typeof origGetInitialProps === "function") pageComponent.getInitialProps = getInitialPropsWrapper(origGetInitialProps);
const getStaticProps = typeof origGetStaticProps === "function" ? BugTrack.wrapGetStaticPropsWithBugTrack(origGetStaticProps, "__ROUTE__") : void 0;
const getServerSideProps = typeof origGetServerSideProps === "function" ? BugTrack.wrapGetServerSidePropsWithBugTrack(origGetServerSideProps, "__ROUTE__") : void 0;
var pageWrapperTemplate_default = pageComponent ? BugTrack.wrapPageComponentWithBugTrack(pageComponent) : pageComponent;
export { pageWrapperTemplate_default as default, getServerSideProps, getStaticProps };
