export function traffic(ua: string) {
  if (
    /linkedinbot|whatsapp|telegrambot|discordbot|slackbot|facebookexternalhit|facebot|twitterbot|preview|skypeuripreview|meta-external/i.test(
      ua,
    )
  )
    return "LINK_PREVIEW";
  if (/uptime|pingdom|statuscake|betterstack|monitor|datadog|healthcheck|checkly/i.test(ua))
    return "MONITORING";
  if (/headless|playwright|puppeteer|selenium|lighthouse|pagespeed|cypress/i.test(ua))
    return "AUTOMATED_TEST";
  if (
    /bot\b|spider|crawl|google-inspection|perplexity|chatgpt|claude|anthropic|bytespider|safelinks|proofpoint|barracuda|mimecast|linkcheck|urlscan|scanner/i.test(
      ua,
    )
  )
    return "CONFIRMED_BOT";
  if (!ua || /curl\/|python-requests|httpclient|wget\//i.test(ua)) return "SUSPECTED_AUTOMATION";
  return "ELIGIBLE_VISITOR";
}
export const publicPath =
  /^\/(?:projects(?:\/(?:stories|[\w-]{1,100}))?|achievements|research|recruiter|writing)?$/;
