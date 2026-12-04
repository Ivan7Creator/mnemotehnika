import { handleDeleteUserRequest } from "../lib/admin-api.js";
import { nodeRequestToWebRequest, sendWebResponseToNode } from "../lib/attention-api.js";

export default async function handler(req, res) {
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
  const proto = req.headers["x-forwarded-proto"] || "https";
  const response = await handleDeleteUserRequest(nodeRequestToWebRequest(req, `${proto}://${host}`));
  await sendWebResponseToNode(res, response);
}
