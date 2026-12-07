# Course data registers

The site loads these JSON files directly (`src/content.config.ts`) and the
content check validates them (`scripts/check-content.mjs`):

| File | Contents |
|---|---|
| `curriculum.json` | The twenty lessons: titles, minutes, modules, objectives, outcomes, completion rules, sources, assets |
| `asset-register.json` | Every course asset and its status |
| `video-briefs.json` | Optional video briefs (no video is required to complete the course) |
| `source-register.json` | Sources and optional reading |

The `.csv` files are copies for spreadsheet users and are not read by the site.
If you edit a JSON file, update its CSV or delete it.
