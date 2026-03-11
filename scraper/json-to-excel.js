const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const OUTPUT_EXCEL = path.join(__dirname, '..', 'American_Olean_FINAL.xlsx');

console.log('📊 Converting JSON to Excel\n');

if (!fs.existsSync(PRODUCTS_FILE)) {
  console.log('❌ products.json not found');
  process.exit(1);
}

const { metadata, products } = JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf-8'));

console.log(`📦 Products to export: ${products.length}`);

// Map back to original Excel column names
const excelData = products.map(p => ({
  'SKU': p.sku,
  'Product Description (Trade Name)': p.product_name,
  'Collection / Series Name': p.collection,
  'Color Code': p.color_code,
  'Color Name': p.color_name,
  'Size': p.size,
  'Material': p.material,
  'Actual Material': p.actual_material,
  'Appearance': p.appearance,
  'Shade Variation': p.shade_variation,
  'Thickness': p.thickness,
  'SQFT In Carton': p.sqft_carton,
  'Pieces in Carton': p.pieces_carton,
  'Spec Sheet': p.spec_sheet,
  'Safety Sheet': p.safety_sheet,
  'Installation Guide 1': p.install_guide,
  'Bullet 1': p.description,
  'Image1': p.image_url,
  'Image Source': p.image_source || ''
}));

// Create workbook
const wb = XLSX.utils.book_new();
const ws = XLSX.utils.json_to_sheet(excelData);

// Set column widths
const colWidths = [
  { wch: 20 },  // SKU
  { wch: 40 },  // Product Name
  { wch: 20 },  // Collection
  { wch: 10 },  // Color Code
  { wch: 20 },  // Color Name
  { wch: 10 },  // Size
  { wch: 12 },  // Material
  { wch: 15 },  // Actual Material
  { wch: 15 },  // Appearance
  { wch: 12 },  // Shade
  { wch: 10 },  // Thickness
  { wch: 12 },  // SQFT
  { wch: 10 },  // Pieces
  { wch: 50 },  // Spec Sheet
  { wch: 50 },  // Safety Sheet
  { wch: 50 },  // Install Guide
  { wch: 60 },  // Description
  { wch: 80 },  // Image URL
  { wch: 15 },  // Image Source
];
ws['!cols'] = colWidths;

XLSX.utils.book_append_sheet(wb, ws, 'Products');

// Write file
XLSX.writeFile(wb, OUTPUT_EXCEL);

// Stats
const withImages = products.filter(p => p.image_url && p.image_url.includes('scene7')).length;

console.log('\n' + '='.repeat(50));
console.log('📊 EXPORT COMPLETE');
console.log('='.repeat(50));
console.log(`✅ Total products: ${products.length}`);
console.log(`🖼️ With images: ${withImages} (${Math.round(withImages/products.length*100)}%)`);
console.log(`💾 Saved to: ${OUTPUT_EXCEL}`);
