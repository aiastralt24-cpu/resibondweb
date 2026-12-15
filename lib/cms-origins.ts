type CmsOriginEnv = {
  NODE_ENV?: string;
  PAYLOAD_SERVER_URL?: string;
  NEXT_PUBLIC_SITE_URL?: string;
};

export function cmsOrigins(env: CmsOriginEnv) {
  const production = env.NODE_ENV === "production";
  const configured = env.PAYLOAD_SERVER_URL || (production ? env.NEXT_PUBLIC_SITE_URL : undefined);
  let serverURL: string | undefined;

  if (configured) {
    let url: URL;
    try {
      url = new URL(configured);
    } catch {
      throw new Error("PAYLOAD_SERVER_URL must be an absolute site origin.");
    }
    const localHttp = !production && url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if ((!localHttp && url.protocol !== "https:") || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
      throw new Error("PAYLOAD_SERVER_URL must be an HTTPS origin (HTTP is allowed on localhost in development).");
    }
    serverURL = url.origin;
  } else if (production) {
    throw new Error("Production CMS requires PAYLOAD_SERVER_URL or NEXT_PUBLIC_SITE_URL.");
  }

  const csrf = production ? [] : ["http://localhost:3000", "http://127.0.0.1:3000"];
  if (serverURL) csrf.push(serverURL);
  return { serverURL, csrf: [...new Set(csrf)] };
}
