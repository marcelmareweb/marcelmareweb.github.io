# Deploying to Cloudflare Pages

The course is a static site. Cloudflare Pages (free plan) builds it from the
private GitHub repository and serves it at `https://learn.thespottedape.com`
(DECISIONS.md O-04).

## How releases work

| Branch | What Cloudflare does |
|---|---|
| `main` | Nothing. This is where development lands; GitHub runs `verify.yml` on every push. |
| `production` | Builds and publishes the live site. |
| any other | Nothing (preview builds are switched off; see step 3). |

**To release:** merge `main` into `production` and push it, only after
`npm run verify` passes and the release is approved:

```sh
git checkout production && git merge --ff-only main && git push && git checkout main
```

**To roll back:** in the Cloudflare dashboard, open the project, Deployments,
pick an earlier production deployment and choose "Rollback to this deployment".

The `production` branch does not exist yet. Creating and pushing it is the
launch: until then nothing is published.

## One-time setup (owner)

1. **GitHub:** the private repository `spottedape/solar-course` exists and `main`
   is pushed.
2. **Cloudflare account:** sign up for the free plan at dash.cloudflare.com. You
   do not need to move the thespottedape.com domain to Cloudflare.
3. **Create the project:** Workers & Pages → Create → Pages → Connect to Git →
   authorise GitHub for the `solar-course` repository only → select it.
   - Project name: `solar-course` (gives `solar-course.pages.dev`)
   - Production branch: `production`
   - Framework preset: Astro
   - Build command: `npm run check && npm test && npm run build`
   - Build output directory: `dist`
   - Environment variable: `NODE_VERSION` = `24`
   
   Save. The first build will fail or wait because `production` does not exist
   yet; that is expected. Then, under Settings → Builds & deployments → Branch
   control, set **Preview branches** to **None**, so work in progress is never
   published at a `*.pages.dev` address.
4. **Launch:** create the `production` branch from `main` and push it
   (`git push origin main:production`). Cloudflare builds and serves the site at
   `https://solar-course.pages.dev`. Check it.
5. **Custom domain:** in the project, Custom domains → Set up a custom domain →
   `learn.thespottedape.com`. Cloudflare shows a DNS record to add. At the
   provider that manages thespottedape.com DNS, add:

   | Type | Name | Target |
   |---|---|---|
   | CNAME | `learn` | `solar-course.pages.dev` |

   This does not touch the main site's records. Cloudflare issues the HTTPS
   certificate once the record resolves (minutes to a few hours).
6. **Point the main site at it** (separate change in `../the-spotted-ape`): the
   course links in `/courses`, `/learning/` and `src/data/practice.ts`. The Quarto
   archive at `/Courses/solar-investment/` stays served.

## What the build includes

- `public/_headers`: security headers and long caching for hashed assets and the font.
- Every page carries a canonical link to `learn.thespottedape.com`, so search
  engines treat the `solar-course.pages.dev` copy as a duplicate.
- The browser test (`npm run test:browser`) needs Chrome and does not run on
  Cloudflare; it runs locally and in GitHub's `verify.yml`.

## Free plan limits

At the time of writing: 500 builds a month, unlimited bandwidth and requests,
20,000 files per site, 25 MiB per file. The course is 38 pages, so none is close.
Check Cloudflare's current Pages limits page before relying on these figures.
