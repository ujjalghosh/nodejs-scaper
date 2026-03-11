# Quick Reference - Scraper Commands

## Available Commands

| Command | Description | Duration |
|---------|-------------|----------|
| `npm run excel-to-json` | Convert source Excel to JSON | ~3 sec |
| `npm run scrape:test` | Test scrape (5 codes) | ~1 min |
| `npm run scrape:full` | Full scrape (116 codes) | ~22 min |
| `npm run apply-images` | Match images to products | ~3 sec |
| `npm run build-html` | Generate HTML catalog | ~3 sec |
| `npm run json-to-excel` | Export to Excel | ~3 sec |
| `npm run full-pipeline` | Run all steps | ~25 min |

## Typical Workflow

```bash
# First time setup
cd scraper
npm install

# Run full pipeline
npm run excel-to-json
npm run scrape:full
npm run apply-images
npm run build-html
npm run json-to-excel

# Open result
start ..\index.html
```

## Re-run After Excel Changes

If source Excel is updated:

```bash
npm run excel-to-json    # Re-import data
npm run apply-images     # Re-match existing images
npm run build-html       # Rebuild HTML
npm run json-to-excel    # Re-export
```

## Re-scrape Images

If website images changed:

```bash
npm run scrape:full      # Re-scrape all
npm run apply-images     # Re-match
npm run build-html       # Rebuild
npm run json-to-excel    # Re-export
```

## Output Locations

- **HTML Catalog**: `../index.html`
- **Final Excel**: `../American_Olean_FINAL.xlsx`
- **Product Data**: `data/products.json`
- **Scraped Images**: `data/scraped_images.json`
