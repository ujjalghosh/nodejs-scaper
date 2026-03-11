const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const SCRAPED_FILE = path.join(DATA_DIR, 'scraped_images.json');

console.log('🖼️ Applying Scraped Images to Products\n');

// Load files
if (!fs.existsSync(PRODUCTS_FILE)) {
  console.log('❌ products.json not found. Run: npm run excel-to-json');
  process.exit(1);
}

if (!fs.existsSync(SCRAPED_FILE)) {
  console.log('❌ scraped_images.json not found. Run: npm run scrape');
  process.exit(1);
}

const productsData = JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf-8'));
const scrapedData = JSON.parse(fs.readFileSync(SCRAPED_FILE, 'utf-8'));

const products = productsData.products;
const scrapedImages = scrapedData.images;

console.log(`📦 Products: ${products.length}`);
console.log(`🖼️ Scraped images: ${scrapedImages.length}\n`);

// Build lookup: color_code -> { size -> image_url }
const imageLookup = {};
scrapedImages.forEach(img => {
  // Skip placeholder images
  if (!img.image_url || !img.image_url.includes('scene7.com')) {
    return;
  }
  
  const cc = img.color_code.toUpperCase();
  if (!imageLookup[cc]) {
    imageLookup[cc] = {};
  }
  
  // Normalize size (remove spaces, uppercase)
  let size = (img.size || 'DEFAULT').toUpperCase().replace(/\s/g, '');
  
  // Handle combined sizes like "15X30,4X8,5X30" - split and add each
  if (size.includes(',')) {
    const sizes = size.split(',');
    sizes.forEach(s => {
      const normalizedSize = s.trim().toUpperCase();
      if (!imageLookup[cc][normalizedSize]) {
        imageLookup[cc][normalizedSize] = img;
      }
    });
  } else {
    // Keep the first (best) image for each size
    if (!imageLookup[cc][size]) {
      imageLookup[cc][size] = img;
    }
  }
});

console.log(`🎨 Unique color codes with images: ${Object.keys(imageLookup).length}\n`);

// Match products to images
let matched = 0;
let unmatched = 0;
let matchedBySize = 0;
let matchedByDefault = 0;

const unmatchedProducts = [];

products.forEach(product => {
  const cc = product.color_code.toUpperCase();
  const productSize = (product.size || '').toUpperCase().replace(/\s/g, '');
  
  if (imageLookup[cc]) {
    const colorImages = imageLookup[cc];
    
    // Priority 1: Exact size match
    if (productSize && colorImages[productSize]) {
      product.image_url = colorImages[productSize].image_url;
      product.image_source = 'exact_size_match';
      matched++;
      matchedBySize++;
    }
    // Priority 2: Try common size variations
    else {
      let found = false;
      
      // Try matching variations
      const sizeVariations = [
        productSize,
        productSize.replace('X', 'x'),
        productSize.replace('x', 'X'),
        // Try without leading zeros
        productSize.replace(/^0/, ''),
        // Try common patterns for this product type
        '12X24', '1X1', '2X2', '12X12', '24X24', '8X40', '15X30', '24X48', '8X24',
        '4X12', '2X5', '4X4', '1X2', '2X1', '8X9', '6X18', '1X6',
        'DEFAULT'
      ];
      
      for (const trySize of sizeVariations) {
        if (colorImages[trySize] && colorImages[trySize].image_url.includes('scene7.com')) {
          product.image_url = colorImages[trySize].image_url;
          product.image_source = `matched_${trySize}`;
          matched++;
          matchedByDefault++;
          found = true;
          break;
        }
      }
      
      // Fallback: use any available scene7 image for this color
      if (!found) {
        const validImages = Object.values(colorImages).filter(img => 
          img.image_url && img.image_url.includes('scene7.com')
        );
        
        if (validImages.length > 0) {
          product.image_url = validImages[0].image_url;
          product.image_source = 'color_fallback';
          matched++;
          matchedByDefault++;
        } else {
          product.image_url = '';
          unmatched++;
          unmatchedProducts.push({ sku: product.sku, color_code: cc, size: productSize });
        }
      }
    }
  } else {
    unmatched++;
    unmatchedProducts.push({ sku: product.sku, color_code: cc, size: productSize });
  }
});

// Update metadata
productsData.metadata.images_applied_at = new Date().toISOString();
productsData.metadata.matched = matched;
productsData.metadata.unmatched = unmatched;

// Save updated products
fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(productsData, null, 2));

console.log('='.repeat(50));
console.log('📊 IMAGE MATCHING RESULTS');
console.log('='.repeat(50));
console.log(`✅ Matched: ${matched}/${products.length} (${Math.round(matched/products.length*100)}%)`);
console.log(`   • By exact size: ${matchedBySize}`);
console.log(`   • By fallback: ${matchedByDefault}`);
console.log(`❌ Unmatched: ${unmatched}`);

if (unmatchedProducts.length > 0 && unmatchedProducts.length <= 20) {
  console.log('\n⚠️ Unmatched products:');
  unmatchedProducts.forEach(p => {
    console.log(`   ${p.sku} (${p.color_code}, ${p.size || 'no size'})`);
  });
}

// Show match distribution by collection
const collectionStats = {};
products.forEach(p => {
  const coll = p.collection || 'Unknown';
  if (!collectionStats[coll]) {
    collectionStats[coll] = { total: 0, matched: 0 };
  }
  collectionStats[coll].total++;
  if (p.image_url && p.image_url.includes('scene7')) {
    collectionStats[coll].matched++;
  }
});

console.log('\n📁 By Collection:');
Object.entries(collectionStats).sort((a, b) => b[1].total - a[1].total).forEach(([coll, stats]) => {
  const pct = Math.round(stats.matched / stats.total * 100);
  console.log(`   ${coll}: ${stats.matched}/${stats.total} (${pct}%)`);
});

console.log(`\n✅ Updated: ${PRODUCTS_FILE}`);
