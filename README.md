# American Olean Product Catalog Scraper

A Node.js-based web scraper that extracts product images from the American Olean website and generates an interactive HTML catalog with Excel-like filtering capabilities.

## Features

- **Web Scraping**: Extracts product images from americanolean.com using Puppeteer
- **Color Code Validation**: Uses hidden field `sample.Product.ColorCode` to ensure accurate image matching
- **Excel Import/Export**: Read source data from Excel, export results to Excel
- **Interactive HTML Catalog**: 
  - All 19 columns displayed
  - Excel-like dropdown filters on each column
  - Search within filter dropdowns
  - Multi-select filtering
  - Column show/hide toggle
  - Image modal preview
  - CSV export of filtered data

## Folder Structure

```
american-olean/
├── American_Olean_data_by_cursor_ai_-_Copy.xlsx   # Source Excel file
├── American_Olean_FINAL.xlsx                      # Output Excel with images
├── index.html                                      # Interactive web catalog
├── README.md                                       # This file
└── scraper/                                        # All scraper code
    ├── data/
    │   ├── products.json                          # Processed product data
    │   └── scraped_images.json                    # Scraped image URLs
    ├── node_modules/
    ├── package.json
    ├── excel-to-json.js                           # Excel → JSON converter
    ├── scrape.js                                  # Main scraper
    ├── apply-images.js                            # Match images to products
    ├── build-html.js                              # Generate HTML catalog
    ├── json-to-excel.js                           # JSON → Excel converter
    └── full-pipeline.js                           # Run all steps
```

## Installation

```bash
cd scraper
npm install
```

**Dependencies:**
- `puppeteer` - Headless browser for web scraping
- `xlsx` - Excel file read/write

## Usage

### Run Individual Steps

```bash
cd scraper

# Step 1: Convert Excel to JSON
npm run excel-to-json

# Step 2: Scrape images from website (takes ~20-25 minutes)
npm run scrape:full

# Step 3: Match scraped images to products
npm run apply-images

# Step 4: Generate HTML catalog
npm run build-html

# Step 5: Export to Excel
npm run json-to-excel
```

### Test Mode (5 color codes only)

```bash
npm run scrape:test
```

### Run Full Pipeline

```bash
npm run full-pipeline
```

## How It Works

### 1. Excel to JSON (`excel-to-json.js`)

Reads the source Excel file and converts it to JSON format:
- Extracts all product data (SKU, color code, size, etc.)
- Parses size from product names
- Creates list of unique color codes for scraping

### 2. Web Scraper (`scrape.js`)

For each color code:

1. **Search**: Goes to `https://www.americanolean.com/search#q={COLOR_CODE}`
2. **Navigate**: Clicks the first search result to open product page
3. **Extract**: Finds all `<div class="sample-container">` elements
4. **Validate**: Checks hidden field `sample.Product.ColorCode` matches target
5. **Collect**: Extracts image URL, size, color name, series, finish

**Key validation:**
```html
<input type="hidden" name="sample.Product.ColorCode" value="SN76">
<input type="hidden" name="sample.ImageUrl" value="https://s7d9.scene7.com/...">
```

Only images where `ColorCode` matches the search term are kept.

### 3. Apply Images (`apply-images.js`)

Matches scraped images to products:
- **Priority 1**: Exact size match (color code + size)
- **Priority 2**: Fallback to any image with same color code
- Tracks match source (exact vs fallback)

### 4. Build HTML (`build-html.js`)

Generates interactive HTML catalog with:
- 19 columns (Image, SKU, Product Name, Collection, Color Code, etc.)
- Excel-like filter dropdowns with search
- Global search across all columns
- Column visibility toggle
- Pagination (50 per page)
- Image modal for full-size preview
- CSV export

### 5. JSON to Excel (`json-to-excel.js`)

Exports the product data with matched images back to Excel format.

## Data Columns

| Column | Description | Filterable |
|--------|-------------|------------|
| Image | Product image thumbnail | No |
| SKU | Product SKU code | Yes |
| Product Name | Full product description | Yes |
| Collection | Series/collection name | Yes |
| Color Code | Color identifier (e.g., SN76) | Yes |
| Color Name | Color name (e.g., Plume) | Yes |
| Size | Nominal size (e.g., 12X24) | Yes |
| Material | Ceramic/Porcelain | Yes |
| Actual Material | Detailed material | Yes |
| Appearance | Visual appearance | Yes |
| Shade | Shade variation | Yes |
| Thickness | Product thickness | Yes |
| SQFT | Square feet per carton | Yes |
| Pieces | Pieces per carton | Yes |
| Spec Sheet | Link to spec PDF | No |
| Safety Sheet | Link to safety PDF | No |
| Install Guide | Link to installation PDF | No |
| Description | Product description | No |
| Match Type | How image was matched | Yes |

## Image URL Pattern

American Olean uses Scene7 CDN for images:

```
https://s7d9.scene7.com/is/image/daltile/AO_{ColorCode}_{Size}_{ColorName}_{Finish}?$PRODUCTIMAGE$
```

Example:
```
https://s7d9.scene7.com/is/image/daltile/AO_SN76_1-5_Hex_Msc_Plume_MT_LivePanel_Prop?$PRODUCTIMAGE$
```

## Troubleshooting

### No images found for a color code

The scraper looks for `sample-container` elements with matching `ColorCode` hidden field. If none found, it falls back to URL pattern matching.

### Wrong images returned

Previous versions matched by URL pattern which could return wrong images (e.g., SN76 returning SN70 images). The current version validates using `sample.Product.ColorCode` hidden field.

### Scraper timeout

Increase timeout in `scrape.js`:
```javascript
page.setDefaultNavigationTimeout(60000); // 60 seconds
```

### Missing node_modules

```bash
cd scraper
npm install
```

## Output Files

| File | Description |
|------|-------------|
| `products.json` | All product data with matched image URLs |
| `scraped_images.json` | Raw scraped image data with metadata |
| `index.html` | Interactive web catalog |
| `American_Olean_FINAL.xlsx` | Final Excel with image URLs |

## Tech Stack

- **Node.js** - Runtime
- **Puppeteer** - Browser automation for scraping
- **xlsx** - Excel file handling
- **Vanilla JavaScript** - HTML catalog interactivity

## License

Private project - American Olean product data.
