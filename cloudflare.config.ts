import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "beauzead",
    compatibilityDate: "2026-12-26",
    assets: {
      notFoundHandling: "single-page-application",
    },
    // Both hostnames are served by this Worker when the zone is active
    // in the Cloudflare account used for deployment.
    domains: ["beauzead.com", "www.beauzead.com"],
  },
});
