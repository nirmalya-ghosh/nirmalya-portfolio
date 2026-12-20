import { getRawOwnerSession, ownerOrigin } from "./auth";
import { checkLikelyOwner, isOwnerDeviceExcluded, parseSimpleUA } from "./owner-device";
import { traffic } from "./traffic";
import { cookies } from "next/headers";
export async function eligibility(req: Request, session = getRawOwnerSession()) {
  const auth = await session;
  if (auth) return auth.stage === "verified" ? "OWNER_AUTHENTICATED" : "OWNER_AUTH_PENDING";
  if (process.env.VERCEL_ENV !== "production" || new URL(req.url).origin !== ownerOrigin().origin)
    return process.env.VERCEL_ENV === "preview" ? "PREVIEW" : "DEVELOPMENT";
  if (await isOwnerDeviceExcluded()) return "OWNER_DEVICE";
  const consent = (await cookies()).get("ng_analytics")?.value;
  if (consent !== "yes") return consent ? "CONSENT_DENIED" : "CONSENT_REQUIRED";
  const ua = req.headers.get("user-agent") || "";
  const t = traffic(ua);
  if (t !== "ELIGIBLE_VISITOR") return t;
  const { os, browser } = parseSimpleUA(ua);
  return (await checkLikelyOwner(req.headers.get("x-vercel-forwarded-for") || "", os, browser))
    ? "POSSIBLE_OWNER"
    : t;
}
