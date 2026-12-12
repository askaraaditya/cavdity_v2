/** A font file imported by its path is the URL the bundler serves it from (the same URL the Fontsource stylesheet uses). */
declare module "*.woff2" {
  const url: string;
  export default url;
}
