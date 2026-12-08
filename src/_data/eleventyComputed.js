export default {
  metaTitle: (data) =>
    data.title && !data.isHome ? data.title : data.site.title,
  documentTitle: (data) =>
    data.title && !data.isHome
      ? `${data.title} - ${data.site.title}`
      : data.site.title,
  metaDescription: (data) => data.description || data.site.description,
  canonicalUrl: (data) =>
    data.page?.url ? `${data.site.url}${data.page.url}` : undefined,
};
