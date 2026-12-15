export function validRedirectPath(value: unknown, source = false): value is string {
  return typeof value === "string" && /^\/(?!\/)[a-zA-Z0-9/_\-.]*$/.test(value) && !value.includes("..") && !value.includes("//") &&
    !/^\/(?:api|cms|admin|_next)(?:\/|$)/.test(value) && (!source || value !== "/") && (value === "/" || !value.endsWith("/"));
}
