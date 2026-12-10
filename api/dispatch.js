import backend from "../backend/server.js";

export default function handler(req, res) {
  try {
    const incomingUrl = new URL(req.url || "/", "http://localhost");
    const requestedPath = incomingUrl.searchParams.get("__path") || "";

    incomingUrl.searchParams.delete("__path");

    const routePath = requestedPath
      .split("/")
      .filter(Boolean)
      .join("/");

    if (!routePath) {
      return res.status(400).json({
        success: false,
        message: "API route is missing"
      });
    }

    req.url = `/api/${routePath}${incomingUrl.search}`;

    return backend.app(req, res);
  } catch (error) {
    console.error("MATCHDAY API dispatcher error:", error);

    return res.status(500).json({
      success: false,
      message: "API dispatcher failed"
    });
  }
}
