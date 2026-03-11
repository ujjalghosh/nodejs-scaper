const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const EXCEL_FILE = path.join(__dirname, '..', 'American_Olean_data_by_cursor_ai_-_Copy.xlsx');
const JSON_FILE = path.join(DATA_DIR, 'products.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

console.log('📊 Converting Excel to JSON...\n');

// Read Excel file
const workbook = XLSX.readFile(EXCEL_FILE);
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];

// Convert to JSON
const rawData = XLSX.utils.sheet_to_json(worksheet);

console.log(`📋 Found ${rawData.length} products in Excel\n`);

// Clean and normalize the data
const products = rawData.map((row, index) => {
  // Extract size from SKU or product description
  const sku = row['SKU'] || '';
  const productName = row['Product Description (Trade Name)'] || '';
  
  // Parse size from product name (e.g., "Winter White Rectangle 15X30")
  let size = '';
  const sizeMatch = productName.match(/(\d+X\d+|\d+x\d+)/i);
  if (sizeMatch) {
    size = sizeMatch[1].toUpperCase();
  }
  
  // Also check for special shapes
  if (productName.toLowerCase().includes('hexagon') || sku.includes('HEX')) {
    if (!size) size = '8X9'; // Default hex size
  }
  if (productName.toLowerCase().includes('mosaic') || sku.includes('MSC') || sku.includes('STJ')) {
    if (!size) size = '2X2'; // Default mosaic size
  }
  if (productName.toLowerCase().includes('picket') || sku.includes('PCK')) {
    if (!size) size = '2X5'; // Picket size
  }
  
  return {
    id: index + 1,
    sku: sku,
    product_name: productName,
    collection: row['Collection / Series Name'] || '',
    color_code: (row['Color Code'] || '').toString().toUpperCase().trim(),
    color_name: row['Color Name'] || '',
    size: size,
    material: row['Material'] || '',
    actual_material: row['Actual Material'] || '',
    appearance: row['Appearance'] || '',
    shade_variation: row['Shade Variation'] || '',
    thickness: row['Thickness'] || '',
    sqft_carton: row['SQFT In Carton'] || '',
    pieces_carton: row['Pieces in Carton'] || '',
    spec_sheet: row['Spec Sheet'] || '',
    safety_sheet: row['Safety Sheet'] || '',
    install_guide: row['Installation Guide 1'] || '',
    description: row['Bullet 1'] || '',
    image_url: row['Image1'] || '',
    original_image: row['Image1'] || ''
  };
});

// Get unique color codes for scraping
const colorCodes = [...new Set(products.map(p => p.color_code).filter(c => c))];
console.log(`🎨 Unique color codes: ${colorCodes.length}`);

// Show size distribution
const sizeCounts = {};
products.forEach(p => {
  const key = p.size || 'Unknown';
  sizeCounts[key] = (sizeCounts[key] || 0) + 1;
});
console.log('\n📏 Size distribution:');
Object.entries(sizeCounts).sort((a, b) => b[1] - a[1]).forEach(([size, count]) => {
  console.log(`   ${size}: ${count} products`);
});

// Save to JSON
const output = {
  metadata: {
    total_products: products.length,
    unique_color_codes: colorCodes.length,
    color_codes: colorCodes,
    exported_at: new Date().toISOString()
  },
  products: products
};

fs.writeFileSync(JSON_FILE, JSON.stringify(output, null, 2));

console.log(`\n✅ Saved to: ${JSON_FILE}`);
console.log(`\n📋 Color codes to scrape:`);
console.log(colorCodes.join(', '));
