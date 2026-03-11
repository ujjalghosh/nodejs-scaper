const { execSync } = require('child_process');
const path = require('path');

console.log('🚀 American Olean Full Pipeline\n');
console.log('='.repeat(50));

const steps = [
  { name: 'Excel to JSON', script: 'excel-to-json.js' },
  { name: 'Scrape Images', script: 'scrape.js' },
  { name: 'Apply Images', script: 'apply-images.js' },
  { name: 'Build HTML', script: 'build-html.js' },
  { name: 'Export Excel', script: 'json-to-excel.js' }
];

const testMode = process.argv.includes('--test');
const skipScrape = process.argv.includes('--skip-scrape');

async function run() {
  for (const step of steps) {
    // Skip scraping if flag is set
    if (skipScrape && step.script === 'scrape.js') {
      console.log(`\n⏭️ Skipping: ${step.name}\n`);
      continue;
    }
    
    console.log(`\n📌 Step: ${step.name}`);
    console.log('-'.repeat(40));
    
    try {
      const args = step.script === 'scrape.js' && testMode ? ' --test' : '';
      execSync(`node ${step.script}${args}`, {
        cwd: __dirname,
        stdio: 'inherit'
      });
      console.log(`✅ ${step.name} complete\n`);
    } catch (error) {
      console.log(`❌ ${step.name} failed`);
      if (step.script === 'scrape.js') {
        console.log('   Continuing with next step...\n');
      } else {
        process.exit(1);
      }
    }
  }
  
  console.log('\n' + '='.repeat(50));
  console.log('🎉 PIPELINE COMPLETE');
  console.log('='.repeat(50));
  console.log('\nOutput files:');
  console.log('  📄 products.json - Product data with images');
  console.log('  🌐 index.html - Web view');
  console.log('  📊 American_Olean_FINAL.xlsx - Final Excel');
}

console.log(`\nMode: ${testMode ? 'TEST (5 color codes)' : 'FULL'}`);
console.log(`Skip scrape: ${skipScrape ? 'YES' : 'NO'}`);

run();
