// Old address (site-vault.…workers.dev) → permanent redirect to the new one, keeping the path.
export default {
  fetch(request) {
    const url = new URL(request.url);
    return Response.redirect(`https://aks-archive.coverwall-9d5562.workers.dev${url.pathname}${url.search}`, 301);
  },
};
