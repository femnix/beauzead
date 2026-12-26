# Deploy BEAUZEAD on Cloudflare Workers

This repository is configured for Cloudflare Workers Static Assets using the Cloudflare CLI (cf) and Cloudflare Vite plugin.

## Project settings
- Repository: femnix/beauzead
- Production branch: main
- Build system: Vite 8 + React
- Worker name: beauzead
- SPA fallback: enabled for React Router routes
- Custom hostnames declared: beauzead.com and www.beauzead.com

## Connect GitHub to Cloudflare
1. Open Cloudflare Dashboard → Workers & Pages.
2. Choose Create application → Workers → Connect GitHub.
3. Authorise the Cloudflare GitHub App and select femnix/beauzead.
4. Set production branch to main and root directory to /.
5. Cloudflare should recognise this as a cf project because the repository includes cloudflare.config.ts and the cf package.
6. Use the suggested commands:
   - Build command: npx cf build
   - Deploy command: npx cf deploy --prebuilt
7. Use Node.js 22.19.0 or newer.
8. Save and deploy.

## Custom domain
The Worker config declares beauzead.com and www.beauzead.com. On deployment, Cloudflare must find an active beauzead.com zone in the account selected for this Worker. The domain DNS must be managed by that same Cloudflare account.

If domain attachment reports that the zone is missing, switch to the Cloudflare account that owns beauzead.com before deploying. Do not manually replace existing DNS records without checking what they currently serve.

## Local development
Install dependencies with npm install, then run npm run dev.

Cloudflare runtime preview: npm run cf:dev

Build and deploy from an authenticated local terminal: npm run cf:build and npm run cf:deploy.

## Important notes
- SPA fallback lets direct visits and refreshes on /careers and /careers?page=2 return the React application.
- public/_headers applies basic security headers and cache policy to static assets.
- public/robots.txt and public/sitemap.xml provide crawler files.
- The contact form is still a UI preview and is not connected to an email service or backend.
- No Cloudflare DNS records have been changed by this repository setup.
