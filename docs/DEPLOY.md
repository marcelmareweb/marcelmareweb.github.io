# Publishing

The course is a static site published by GitHub Pages from this repository,
`marcelmareweb/marcelmareweb.github.io`, at https://marcelmareweb.github.io.

## How releases work

| Branch | What happens on push |
|---|---|
| `main` | `deploy.yml` runs `npm run verify` (content check, type check, unit tests, build, Chrome walkthrough). If everything passes, the site is published. If anything fails, nothing is published and the previous version stays live. |
| any other | `verify.yml` runs the same checks. Nothing is published. |

So: do the work on a branch, check it locally with `npm run verify`, then merge
into `main` and push when it is ready to go live.

```sh
git checkout -b improve-lesson-07     # work here, commit as you go
npm run verify
git checkout main && git merge --ff-only improve-lesson-07 && git push
```

Follow a release in the repository's **Actions** tab on GitHub. It takes a few
minutes.

**To roll back:** revert the commit and push (`git revert <commit> && git push`).
The previous version is rebuilt and published.

## Repository settings (already in place)

Settings → Pages → Build and deployment → Source: **GitHub Actions**. The
repository must stay public for free GitHub Pages.

## Optional: a custom domain later

To serve the course at, for example, `learn.thespottedape.com`:

1. At the provider that manages thespottedape.com DNS, add a CNAME record:
   name `learn`, target `marcelmareweb.github.io`. This does not affect the
   main site's records.
2. Add `public/CNAME` containing `learn.thespottedape.com`, and change `site` in
   `astro.config.mjs` to `https://learn.thespottedape.com`.
3. In Settings → Pages, enter the custom domain and tick Enforce HTTPS once
   the certificate is issued.

marcelmareweb.github.io then redirects to the custom domain.

## Before every push

The repository is public. Make sure no planning, pricing, payment, legal or
learner material is committed (see `CLAUDE.md`).
