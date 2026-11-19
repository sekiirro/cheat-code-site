# Cloudflare Workers deployment

The production site is built by Vite into `dist/` and served as Cloudflare Workers Static Assets. The Workers configuration enables single-page application fallback so client-side routes can be opened directly. No database is required.

GitHub Actions deploys every push to `main`. Configure these repository Actions secrets before the first deployment:

- `CLOUDFLARE_API_TOKEN`: a Cloudflare API token with permission to deploy Workers Scripts for the target account.
- `CLOUDFLARE_ACCOUNT_ID`: the target Cloudflare account ID.

The Food Swapper preview database is intentionally excluded from production assets. Its local development endpoint is not part of the production Worker.
