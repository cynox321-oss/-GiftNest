/**
 * Best-effort product URL metadata lookup.
 * The request is user-triggered and sends only the public URL to Microlink.
 * Gift entry remains fully usable when the provider is unavailable or rate-limited.
 */
export async function fetchLinkPreview(inputUrl) {
  let parsed;
  try {
    parsed = new URL(String(inputUrl || "").trim());
  } catch {
    throw new Error("That doesn't look like a valid URL.");
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error("Only http and https links are supported.");
  }

  const endpoint = new URL("https://api.microlink.io/");
  endpoint.searchParams.set("url", parsed.href);
  endpoint.searchParams.set("filter", "status,data.title,data.description,data.image,data.publisher,data.url");

  let response;
  try {
    response = await fetch(endpoint, { headers: { Accept: "application/json" } });
  } catch {
    throw new Error("Couldn't reach the link preview service. You can still save the URL manually.");
  }

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error("The free preview limit has been reached for now. You can still save the URL manually.");
    }
    throw new Error("This page couldn't be previewed. You can still save the URL manually.");
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The preview service returned an unreadable response. Save the URL manually.");
  }

  if (payload?.status !== "success" || !payload?.data) {
    throw new Error("This page didn't provide preview details. You can still save the URL manually.");
  }

  const data = payload.data;
  const hostname = parsed.hostname.replace(/^www\./i, "");
  return {
    title: data.title || "",
    description: data.description || "",
    imageUrl: data.image?.url || "",
    store: data.publisher || hostname,
    url: data.url || parsed.href,
  };
}
