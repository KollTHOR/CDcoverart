// api/itunes.js
export default async function handler(req, res) {
  // Extract the 'endpoint' (search or lookup) and the rest of the query parameters
  const { endpoint, ...params } = req.query;

  // Security: Only allow specific iTunes endpoints
  if (!["search", "lookup"].includes(endpoint)) {
    return res
      .status(400)
      .json({ error: "Invalid endpoint. Allowed: search, lookup" });
  }

  try {
    // Construct the upstream URL to Apple
    const url = new URL(`https://itunes.apple.com/${endpoint}`);

    // Forward all other query parameters (term, id, entity, etc.)
    Object.keys(params).forEach((key) => {
      url.searchParams.append(key, params[key]);
    });

    // Server-side fetch (bypasses CORS)
    const response = await fetch(url.toString());

    if (!response.ok) {
      throw new Error(`iTunes API error: ${response.statusText}`);
    }

    const data = await response.json();

    // Set Cache-Control to reduce hits to your server function (optional but recommended)
    // Cache for 1 hour (3600 seconds)
    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate");

    return res.status(200).json(data);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
