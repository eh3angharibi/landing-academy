const pagesBasePath = process.env.PAGES_BASE_PATH;
const basePath = pagesBasePath ?? "";

export default {
  basePath,
  ...(pagesBasePath !== undefined && {
    output: "export",
    images: { unoptimized: true },
  }),
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};
