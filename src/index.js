
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return Response.json({
        status: "online",
        project: "XB.CHATERPT",
        version: "1.0.0"
      });
    }

    return env.ASSETS.fetch(request);
  }
};
