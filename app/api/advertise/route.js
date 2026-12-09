import { handleAdvertisePost } from "../../../lib/advertiseRequest.js";

export async function POST(request) {
  return handleAdvertisePost(request);
}
