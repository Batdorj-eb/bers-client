import { robotsConfig } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export default function robots() {
  return robotsConfig(SITE_URL);
}
