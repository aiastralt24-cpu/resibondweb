import { REST_DELETE, REST_GET, REST_PATCH, REST_POST, REST_PUT } from "@payloadcms/next/routes";
import config from "@payload-config";
import { cmsRuntimeAvailable, cmsUnavailableResponse } from "@/lib/cms-runtime";

const guarded = (handler: ReturnType<typeof REST_GET>): ReturnType<typeof REST_GET> =>
  (...args) => cmsRuntimeAvailable() ? handler(...args) : Promise.resolve(cmsUnavailableResponse());

export const GET = guarded(REST_GET(config));
export const POST = guarded(REST_POST(config));
export const DELETE = guarded(REST_DELETE(config));
export const PATCH = guarded(REST_PATCH(config));
export const PUT = guarded(REST_PUT(config));
