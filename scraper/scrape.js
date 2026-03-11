const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const SCRAPED_FILE = path.join(DATA_DIR, 'scraped_images.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function scrapeColorCode(page, targetColorCode, retryCount = 0) {
  const results = [];
  const maxRetries = 2;
  
  try {
    const searchUrl = `https://www.americanolean.com/search#q=${targetColorCode}&numberOfResults=30`;
    console.log(`\n🔍 [${targetColorCode}] Searching...`);
    
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await delay(4000);
    
    // Find first search result
    const firstResultLink = await page.evaluate(() => {
      const resultLink = document.querySelector('.CoveoResultLink');
      if (resultLink) return resultLink.href;
      const productLink = document.querySelector('a[href*="/products/"]');
      if (productLink) return productLink.href;
      return null;
    });
    
    if (!firstResultLink) {
      console.log(`   ⚠️ No search results`);
      return results;
    }
    
    // Go to product page
    await page.goto(firstResultLink, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await delay(3000);
    
    // Extract from sample-container using hidden fields
    const productData = await page.evaluate((targetCode) => {
      const variants = [];
      const seenKeys = new Set();
      const targetUpper = targetCode.toUpperCase();
      
      // Find all sample containers
      document.querySelectorAll('.sample-container, .sample-details, .order-sample-container').forEach(container => {
        // Get value from hidden input by name pattern
        const getValue = (namePattern) => {
          const input = container.querySelector(`input[name*="${namePattern}"]`);
          return input ? input.value.trim() : null;
        };
        
        // Get the color code from hidden field - THIS IS THE KEY CHECK
        const colorCode = getValue('Product.ColorCode') || getValue('ColorCode');
        
        // Only process if color code matches our target
        if (!colorCode || colorCode.toUpperCase() !== targetUpper) {
          return; // Skip this container - wrong color code
        }
        
        // Get other fields
        const imageUrl = getValue('ImageUrl');
        const size = getValue('NominalSize') || getValue('Product.NominalSize');
        const colorName = getValue('ColorNameEnglish') || getValue('Product.ColorNameEnglish');
        const series = getValue('SeriesName') || getValue('Product.SeriesName');
        const finish = getValue('Finish') || getValue('Product.Finish');
        const sku = getValue('EncodedSku') || getValue('SampleSku');
        
        if (imageUrl && colorCode) {
          const sizeKey = size ? size.toUpperCase().replace(/\s/g, '') : 'DEFAULT';
          const uniqueKey = colorCode + '_' + sizeKey;
          
          if (!seenKeys.has(uniqueKey)) {
            seenKeys.add(uniqueKey);
            variants.push({
              color_code: colorCode.toUpperCase(),
              size: sizeKey,
              image_url: imageUrl,
              color_name: colorName,
              series: series,
              finish: finish,
              sku: sku,
              source: 'hidden-field'
            });
          }
        }
      });
      
      return variants;
    }, targetColorCode);
    
    if (productData.length > 0) {
      console.log(`   ✅ Found ${productData.length} variant(s) with matching color code:`);
      productData.forEach(p => {
        console.log(`      • ${p.size}: ${p.color_name || ''} (${p.color_code})`);
      });
      results.push(...productData);
    } else {
      console.log(`   ⚠️ No matching color code ${targetColorCode} found in containers`);
      
      // Fallback: Try to find any image with the color code in URL
      const fallbackData = await page.evaluate((targetCode) => {
        const targetUpper = targetCode.toUpperCase();
        const found = [];
        
        document.querySelectorAll('img[src*="scene7.com"]').forEach(img => {
          const src = img.src;
          // Check if URL contains the exact color code pattern
          const pattern = new RegExp(`AO_${targetUpper}_`, 'i');
          if (pattern.test(src)) {
            // Extract size from URL
            const sizeMatch = src.match(/AO_[A-Z0-9]+_([\\d-]+[xX]?[\\d-]*)/i);
            const size = sizeMatch ? sizeMatch[1].toUpperCase().replace('-', '.') : 'DEFAULT';
            
            found.push({
              color_code: targetUpper,
              size: size,
              image_url: src.split('?')[0] + '?$PRODUCTIMAGE$',
              source: 'url-fallback'
            });
          }
        });
        
        // Deduplicate
        const unique = [];
        const seen = new Set();
        found.forEach(f => {
          const key = f.color_code + '_' + f.size;
          if (!seen.has(key)) {
            seen.add(key);
            unique.push(f);
          }
        });
        
        return unique;
      }, targetColorCode);
      
      if (fallbackData.length > 0) {
        console.log(`   📌 Found ${fallbackData.length} from URL pattern:`);
        fallbackData.forEach(p => console.log(`      • ${p.size}`));
        results.push(...fallbackData);
      }
    }
    
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
    if (retryCount < maxRetries) {
      console.log(`   🔄 Retrying... (${retryCount + 1}/${maxRetries})`);
      await delay(3000);
      return scrapeColorCode(page, targetColorCode, retryCount + 1);
    }
  }
  
  return results;
}

async function main() {
  // Load products to get color codes
  if (!fs.existsSync(PRODUCTS_FILE)) {
    console.log('❌ products.json not found. Run: npm run excel-to-json first');
    process.exit(1);
  }
  
  const { metadata } = JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf-8'));
  let colorCodes = metadata.color_codes;
  
  const testMode = process.argv.includes('--test');
  
  if (testMode) {
    // Test with specific problematic codes
    colorCodes = ['SN76', 'SN70', 'ST32', 'WD18', '0A14'];
    console.log('\n⚠️ TEST MODE - Testing 5 color codes\n');
  }
  
  console.log('🚀 American Olean Image Scraper');
  console.log('================================');
  console.log(`📋 Color codes to scrape: ${colorCodes.length}`);
  console.log(`✅ Using hidden field ColorCode validation`);
  
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  });
  
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
  page.setDefaultNavigationTimeout(60000);
  
  const allResults = [];
  let successCount = 0;
  let failCount = 0;
  
  const startTime = Date.now();
  
  for (let i = 0; i < colorCodes.length; i++) {
    const colorCode = colorCodes[i];
    process.stdout.write(`\r[${i + 1}/${colorCodes.length}] Processing ${colorCode}...`.padEnd(50));
    
    const results = await scrapeColorCode(page, colorCode);
    
    if (results.length > 0) {
      allResults.push(...results);
      successCount++;
    } else {
      failCount++;
    }
    
    // Save progress every 10
    if ((i + 1) % 10 === 0) {
      fs.writeFileSync(SCRAPED_FILE, JSON.stringify({ images: allResults }, null, 2));
      console.log(`\n   💾 Saved (${allResults.length} images)`);
    }
    
    await delay(1500);
  }
  
  await browser.close();
  
  // Final save
  const output = {
    metadata: {
      scraped_at: new Date().toISOString(),
      total_color_codes: colorCodes.length,
      successful: successCount,
      failed: failCount,
      total_images: allResults.length,
      duration_seconds: Math.round((Date.now() - startTime) / 1000)
    },
    images: allResults
  };
  
  fs.writeFileSync(SCRAPED_FILE, JSON.stringify(output, null, 2));
  
  console.log('\n\n================================');
  console.log('📊 SCRAPING COMPLETE');
  console.log('================================');
  console.log(`✅ Successful: ${successCount}`);
  console.log(`❌ Failed: ${failCount}`);
  console.log(`📦 Total images: ${allResults.length}`);
  console.log(`⏱️ Duration: ${Math.round((Date.now() - startTime) / 1000)}s`);
  console.log(`💾 Saved: ${SCRAPED_FILE}`);
  
  // Summary by size
  const bySize = {};
  allResults.forEach(r => {
    bySize[r.size] = (bySize[r.size] || 0) + 1;
  });
  console.log(`\n📏 Images by size:`);
  Object.entries(bySize).sort((a,b) => b[1] - a[1]).slice(0, 10).forEach(([size, count]) => {
    console.log(`   ${size}: ${count}`);
  });
}

main().catch(console.error);
