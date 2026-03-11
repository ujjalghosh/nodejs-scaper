const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const HTML_FILE = path.join(__dirname, '..', 'index.html');

console.log('🌐 Building HTML Table View with Excel-like Filters\n');

if (!fs.existsSync(PRODUCTS_FILE)) {
  console.log('❌ products.json not found. Run: npm run excel-to-json');
  process.exit(1);
}

const { metadata, products } = JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf-8'));

const withImages = products.filter(p => p.image_url && p.image_url.includes('scene7')).length;

console.log(`📦 Products: ${products.length}`);
console.log(`🖼️ With images: ${withImages}\n`);

// Define all columns
const columns = [
  { key: 'image_url', label: 'Image', type: 'image', filterable: false, width: '90px' },
  { key: 'sku', label: 'SKU', type: 'text', filterable: true, width: '140px' },
  { key: 'product_name', label: 'Product Name', type: 'text', filterable: true, width: '220px' },
  { key: 'collection', label: 'Collection', type: 'text', filterable: true, width: '130px' },
  { key: 'color_code', label: 'Color Code', type: 'text', filterable: true, width: '90px' },
  { key: 'color_name', label: 'Color Name', type: 'text', filterable: true, width: '130px' },
  { key: 'size', label: 'Size', type: 'text', filterable: true, width: '70px' },
  { key: 'material', label: 'Material', type: 'badge', filterable: true, width: '90px' },
  { key: 'actual_material', label: 'Actual Material', type: 'text', filterable: true, width: '110px' },
  { key: 'appearance', label: 'Appearance', type: 'text', filterable: true, width: '100px' },
  { key: 'shade_variation', label: 'Shade', type: 'text', filterable: true, width: '80px' },
  { key: 'thickness', label: 'Thickness', type: 'text', filterable: true, width: '80px' },
  { key: 'sqft_carton', label: 'SQFT', type: 'number', filterable: true, width: '70px' },
  { key: 'pieces_carton', label: 'Pieces', type: 'number', filterable: true, width: '70px' },
  { key: 'spec_sheet', label: 'Spec', type: 'link', filterable: false, width: '60px' },
  { key: 'safety_sheet', label: 'Safety', type: 'link', filterable: false, width: '60px' },
  { key: 'install_guide', label: 'Install', type: 'link', filterable: false, width: '60px' },
  { key: 'description', label: 'Description', type: 'text', filterable: false, width: '250px' },
  { key: 'image_source', label: 'Match Type', type: 'text', filterable: true, width: '100px' }
];

// Build static header HTML
const headerHTML = columns.map(col => {
  const filterBtn = col.filterable 
    ? `<button class="filter-btn" data-col="${col.key}">▼</button>` 
    : '';
  return `<th data-col="${col.key}" style="min-width: ${col.width};">
    <div class="th-content">
      <span class="th-label" data-sort="${col.key}">${col.label}</span>
      ${filterBtn}
    </div>
    ${col.filterable ? `<div class="filter-dropdown" id="filter-${col.key}"></div>` : ''}
  </th>`;
}).join('\n');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>American Olean Product Catalog</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f0f2f5; font-size: 13px; }
        
        .header { background: linear-gradient(135deg, #1a237e 0%, #0d47a1 100%); color: white; padding: 15px 20px; }
        .header h1 { font-size: 20px; margin-bottom: 6px; }
        .header-stats { display: flex; gap: 15px; font-size: 12px; opacity: 0.9; flex-wrap: wrap; }
        
        .toolbar { background: white; padding: 10px 15px; border-bottom: 1px solid #ddd; display: flex; gap: 10px; align-items: center; flex-wrap: wrap; position: sticky; top: 0; z-index: 200; }
        .search-box { padding: 7px 12px; border: 1px solid #ddd; border-radius: 4px; width: 220px; font-size: 12px; }
        .btn { padding: 7px 14px; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; font-size: 12px; background: white; }
        .btn:hover { background: #f5f5f5; }
        
        .active-filters { padding: 8px 15px; background: #fff8e1; border-bottom: 1px solid #ffe082; display: none; flex-wrap: wrap; gap: 6px; align-items: center; }
        .active-filters.show { display: flex; }
        .filter-tag { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; background: #e3f2fd; border-radius: 12px; font-size: 11px; }
        .filter-tag .remove { cursor: pointer; font-weight: bold; color: #666; margin-left: 2px; }
        .filter-tag .remove:hover { color: #d32f2f; }
        
        .table-container { background: white; overflow: auto; max-height: calc(100vh - 160px); }
        
        table { border-collapse: collapse; width: 100%; table-layout: fixed; }
        
        thead { position: sticky; top: 0; z-index: 50; }
        
        th { 
            background: #f8f9fa; 
            padding: 0;
            text-align: left; 
            border-bottom: 2px solid #dee2e6;
            font-weight: 600;
            font-size: 12px;
            position: relative;
            vertical-align: middle;
        }
        
        .th-content {
            display: flex;
            align-items: center;
            padding: 8px 6px;
            gap: 4px;
        }
        
        .th-label { 
            cursor: pointer; 
            flex: 1;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .th-label:hover { color: #1a237e; }
        
        .filter-btn {
            width: 18px;
            height: 18px;
            border: none;
            background: #e0e0e0;
            cursor: pointer;
            font-size: 9px;
            color: #666;
            border-radius: 3px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        .filter-btn:hover { background: #bdbdbd; }
        .filter-btn.active { background: #1a237e; color: white; }
        
        .filter-dropdown {
            display: none;
            position: absolute;
            top: 100%;
            left: 0;
            background: white;
            border: 1px solid #ccc;
            border-radius: 4px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            min-width: 200px;
            max-width: 280px;
            z-index: 1000;
        }
        .filter-dropdown.show { display: block; }
        
        .filter-header {
            padding: 8px;
            border-bottom: 1px solid #eee;
            display: flex;
            gap: 6px;
        }
        .filter-header input {
            flex: 1;
            padding: 5px 8px;
            border: 1px solid #ddd;
            border-radius: 3px;
            font-size: 11px;
        }
        
        .filter-options {
            max-height: 220px;
            overflow-y: auto;
            padding: 4px 0;
        }
        .filter-option {
            display: flex;
            align-items: center;
            padding: 5px 8px;
            cursor: pointer;
            gap: 6px;
            font-size: 11px;
        }
        .filter-option:hover { background: #f5f5f5; }
        .filter-option.hidden { display: none; }
        .filter-option input { margin: 0; flex-shrink: 0; }
        .filter-option .label { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .filter-option .count { color: #999; font-size: 10px; flex-shrink: 0; }
        
        .filter-footer {
            padding: 6px 8px;
            border-top: 1px solid #eee;
            display: flex;
            gap: 6px;
            justify-content: space-between;
        }
        .filter-footer button {
            padding: 4px 10px;
            border: 1px solid #ddd;
            border-radius: 3px;
            cursor: pointer;
            font-size: 11px;
            background: white;
        }
        .filter-footer .select-btns { display: flex; gap: 4px; }
        .filter-footer .select-btns button { padding: 4px 8px; }
        .filter-footer .apply-btn { background: #1a237e; color: white; border-color: #1a237e; }
        
        td { 
            padding: 6px; 
            border-bottom: 1px solid #eee; 
            vertical-align: middle;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            font-size: 12px;
        }
        tr:hover td { background: #f8f9fa; }
        
        .img-thumb { 
            width: 60px; 
            height: 60px; 
            object-fit: cover; 
            border-radius: 4px; 
            cursor: pointer; 
            border: 1px solid #ddd;
            display: block;
        }
        .no-img { 
            width: 60px; 
            height: 60px; 
            background: #f5f5f5; 
            border-radius: 4px; 
            display: flex; 
            align-items: center; 
            justify-content: center; 
            color: #bbb; 
            font-size: 9px;
            border: 1px solid #eee;
        }
        
        .badge { display: inline-block; padding: 2px 6px; border-radius: 10px; font-size: 10px; font-weight: 500; }
        .badge-ceramic { background: #e3f2fd; color: #1565c0; }
        .badge-porcelain { background: #fce4ec; color: #c2185b; }
        
        .sku-cell { font-family: 'Consolas', monospace; font-size: 11px; color: #555; }
        .color-code { font-weight: 600; color: #1a237e; }
        .size-badge { background: #f0f0f0; padding: 2px 5px; border-radius: 3px; font-size: 10px; }
        .link-cell a { color: #1976d2; text-decoration: none; font-size: 10px; }
        .link-cell a:hover { text-decoration: underline; }
        
        .modal { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.85); z-index: 2000; justify-content: center; align-items: center; }
        .modal.active { display: flex; }
        .modal img { max-width: 90%; max-height: 90%; border-radius: 8px; }
        .modal-close { position: absolute; top: 15px; right: 25px; color: white; font-size: 28px; cursor: pointer; }
        
        .pagination { display: flex; justify-content: center; gap: 4px; padding: 12px; background: white; border-top: 1px solid #eee; }
        .page-btn { padding: 5px 10px; border: 1px solid #ddd; background: white; cursor: pointer; border-radius: 3px; font-size: 11px; }
        .page-btn.active { background: #1a237e; color: white; border-color: #1a237e; }
        .page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        
        .column-panel { 
            display: none; 
            position: fixed; 
            right: 15px; 
            top: 55px; 
            background: white; 
            border: 1px solid #ddd; 
            border-radius: 6px; 
            box-shadow: 0 4px 15px rgba(0,0,0,0.15); 
            padding: 12px; 
            width: 220px; 
            max-height: 350px; 
            overflow-y: auto; 
            z-index: 300; 
        }
        .column-panel.show { display: block; }
        .column-panel h3 { margin-bottom: 8px; font-size: 13px; border-bottom: 1px solid #eee; padding-bottom: 6px; }
        .column-toggle { display: flex; align-items: center; gap: 6px; padding: 4px 0; }
        .column-toggle input { margin: 0; }
        .column-toggle label { font-size: 11px; cursor: pointer; }
    </style>
</head>
<body>
    <div class="header">
        <h1>🏠 American Olean Product Catalog</h1>
        <div class="header-stats">
            <span>📦 ${products.length} Products</span>
            <span>🖼️ ${withImages} Images</span>
            <span>🎨 ${metadata.unique_color_codes} Colors</span>
        </div>
    </div>
    
    <div class="toolbar">
        <input type="text" class="search-box" id="globalSearch" placeholder="🔍 Search all columns...">
        <button class="btn" id="colBtn">📊 Columns</button>
        <button class="btn" id="clearBtn">🔄 Clear All</button>
        <button class="btn" id="exportBtn">📥 Export</button>
        <span style="margin-left: auto; color: #666; font-size: 12px;" id="rowCount"></span>
    </div>
    
    <div class="active-filters" id="activeFilters"></div>
    
    <div class="table-container">
        <table>
            <thead>
                <tr>${headerHTML}</tr>
            </thead>
            <tbody id="tableBody"></tbody>
        </table>
    </div>
    
    <div class="pagination" id="pagination"></div>
    
    <div class="modal" id="imageModal">
        <span class="modal-close">&times;</span>
        <img id="modalImage" src="" alt="">
    </div>
    
    <div class="column-panel" id="columnPanel">
        <h3>Show/Hide Columns</h3>
        <div id="columnToggles"></div>
    </div>
    
    <script>
        const products = ${JSON.stringify(products)};
        const columns = ${JSON.stringify(columns)};
        
        let filteredProducts = [...products];
        let currentPage = 1;
        const pageSize = 50;
        let sortCol = '';
        let sortDir = 'asc';
        let columnFilters = {};
        let visibleColumns = new Set(columns.map(c => c.key));
        let activeDropdown = null;
        
        // DOM Elements
        const tableBody = document.getElementById('tableBody');
        const pagination = document.getElementById('pagination');
        const rowCount = document.getElementById('rowCount');
        const activeFiltersEl = document.getElementById('activeFilters');
        const columnPanel = document.getElementById('columnPanel');
        const modal = document.getElementById('imageModal');
        const modalImage = document.getElementById('modalImage');
        
        // Initialize
        function init() {
            buildColumnToggles();
            setupEventListeners();
            renderTable();
            updateRowCount();
        }
        
        function setupEventListeners() {
            // Global search
            document.getElementById('globalSearch').addEventListener('input', debounce(applyFilters, 200));
            
            // Buttons
            document.getElementById('colBtn').addEventListener('click', () => columnPanel.classList.toggle('show'));
            document.getElementById('clearBtn').addEventListener('click', clearAllFilters);
            document.getElementById('exportBtn').addEventListener('click', exportCSV);
            
            // Filter buttons
            document.querySelectorAll('.filter-btn').forEach(btn => {
                btn.addEventListener('click', (e) => toggleFilterDropdown(e, btn.dataset.col));
            });
            
            // Sort labels
            document.querySelectorAll('.th-label[data-sort]').forEach(label => {
                label.addEventListener('click', () => sortTable(label.dataset.sort));
            });
            
            // Modal
            modal.addEventListener('click', () => modal.classList.remove('active'));
            document.querySelector('.modal-close').addEventListener('click', () => modal.classList.remove('active'));
            
            // Close dropdowns on outside click
            document.addEventListener('click', (e) => {
                if (!e.target.closest('.filter-dropdown') && !e.target.closest('.filter-btn')) {
                    closeAllDropdowns();
                }
                if (!e.target.closest('.column-panel') && !e.target.closest('#colBtn')) {
                    columnPanel.classList.remove('show');
                }
            });
            
            // Keyboard
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    modal.classList.remove('active');
                    closeAllDropdowns();
                    columnPanel.classList.remove('show');
                }
            });
        }
        
        function debounce(fn, delay) {
            let t;
            return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
        }
        
        function toggleFilterDropdown(e, colKey) {
            e.stopPropagation();
            const dropdown = document.getElementById('filter-' + colKey);
            const btn = e.target.closest('.filter-btn');
            
            if (activeDropdown && activeDropdown !== colKey) {
                closeAllDropdowns();
            }
            
            const isOpen = dropdown.classList.contains('show');
            
            if (isOpen) {
                dropdown.classList.remove('show');
                btn.classList.remove('active');
                activeDropdown = null;
            } else {
                populateFilterDropdown(colKey);
                dropdown.classList.add('show');
                btn.classList.add('active');
                activeDropdown = colKey;
            }
        }
        
        function closeAllDropdowns() {
            document.querySelectorAll('.filter-dropdown.show').forEach(d => d.classList.remove('show'));
            document.querySelectorAll('.filter-btn.active').forEach(b => b.classList.remove('active'));
            activeDropdown = null;
        }
        
        function populateFilterDropdown(colKey) {
            const dropdown = document.getElementById('filter-' + colKey);
            
            // Get unique values with counts
            const valueCounts = {};
            products.forEach(p => {
                const rawVal = p[colKey];
                const val = (rawVal === null || rawVal === undefined || rawVal === '') ? '(Blank)' : String(rawVal).trim();
                valueCounts[val] = (valueCounts[val] || 0) + 1;
            });
            
            const sortedValues = Object.keys(valueCounts).sort((a, b) => {
                if (a === '(Blank)') return 1;
                if (b === '(Blank)') return -1;
                return a.localeCompare(b);
            });
            
            const selected = columnFilters[colKey] || new Set();
            
            dropdown.innerHTML = 
                '<div class="filter-header">' +
                    '<input type="text" placeholder="Search..." id="search-' + colKey + '">' +
                '</div>' +
                '<div class="filter-options" id="options-' + colKey + '">' +
                    sortedValues.map(val => {
                        const safeVal = val.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
                        const safeId = colKey + '_' + val.replace(/[^a-zA-Z0-9]/g, '_');
                        return '<div class="filter-option" data-value="' + safeVal + '">' +
                            '<input type="checkbox" id="' + safeId + '" ' + (selected.has(val) ? 'checked' : '') + '>' +
                            '<span class="label">' + (val === '(Blank)' ? '<em>(Blank)</em>' : val) + '</span>' +
                            '<span class="count">' + valueCounts[val] + '</span>' +
                        '</div>';
                    }).join('') +
                '</div>' +
                '<div class="filter-footer">' +
                    '<div class="select-btns">' +
                        '<button onclick="selectAll(\\'' + colKey + '\\')">All</button>' +
                        '<button onclick="selectNone(\\'' + colKey + '\\')">None</button>' +
                    '</div>' +
                    '<button class="apply-btn" onclick="applyFilter(\\'' + colKey + '\\')">Apply</button>' +
                '</div>';
            
            // Search functionality - use event delegation
            const searchInput = document.getElementById('search-' + colKey);
            if (searchInput) {
                searchInput.oninput = function() {
                    const search = this.value.toLowerCase().trim();
                    const options = document.querySelectorAll('#options-' + colKey + ' .filter-option');
                    
                    options.forEach(opt => {
                        const val = (opt.dataset.value || '').toLowerCase();
                        const labelText = opt.querySelector('.label') ? opt.querySelector('.label').textContent.toLowerCase() : val;
                        
                        // Show all if search is empty
                        if (search === '') {
                            opt.classList.remove('hidden');
                            return;
                        }
                        
                        // Match against value and label text
                        const matches = val.includes(search) || labelText.includes(search);
                        
                        // Special handling for blank
                        const isBlankOption = val === '(blank)' || labelText.includes('blank');
                        const matchesBlank = isBlankOption && ('blank'.includes(search) || 'empty'.includes(search));
                        
                        opt.classList.toggle('hidden', !matches && !matchesBlank);
                    });
                };
            }
            
            // Click on option to toggle checkbox - use event delegation
            const optionsContainer = document.getElementById('options-' + colKey);
            if (optionsContainer) {
                optionsContainer.onclick = function(e) {
                    const opt = e.target.closest('.filter-option');
                    if (opt && e.target.type !== 'checkbox') {
                        const cb = opt.querySelector('input[type="checkbox"]');
                        if (cb) cb.checked = !cb.checked;
                    }
                };
            }
        }
        
        function selectAll(colKey) {
            document.querySelectorAll('#options-' + colKey + ' .filter-option:not(.hidden) input').forEach(cb => cb.checked = true);
        }
        
        function selectNone(colKey) {
            document.querySelectorAll('#options-' + colKey + ' .filter-option input').forEach(cb => cb.checked = false);
        }
        
        function applyFilter(colKey) {
            const options = document.querySelectorAll('#options-' + colKey + ' .filter-option');
            const selected = new Set();
            
            options.forEach(opt => {
                if (opt.querySelector('input').checked) {
                    selected.add(opt.dataset.value);
                }
            });
            
            if (selected.size === 0 || selected.size === options.length) {
                delete columnFilters[colKey];
            } else {
                columnFilters[colKey] = selected;
            }
            
            closeAllDropdowns();
            applyFilters();
            renderActiveFilters();
        }
        
        function clearAllFilters() {
            columnFilters = {};
            document.getElementById('globalSearch').value = '';
            applyFilters();
            renderActiveFilters();
        }
        
        function renderActiveFilters() {
            const tags = [];
            
            for (const [colKey, values] of Object.entries(columnFilters)) {
                const col = columns.find(c => c.key === colKey);
                const label = col ? col.label : colKey;
                
                if (values.size <= 3) {
                    values.forEach(val => {
                        tags.push('<span class="filter-tag">' + label + ': ' + val + 
                            '<span class="remove" data-col="' + colKey + '" data-val="' + val.replace(/"/g, '&quot;') + '">×</span></span>');
                    });
                } else {
                    tags.push('<span class="filter-tag">' + label + ': ' + values.size + ' selected' +
                        '<span class="remove" data-col="' + colKey + '" data-val="__all__">×</span></span>');
                }
            }
            
            activeFiltersEl.innerHTML = tags.join('');
            activeFiltersEl.classList.toggle('show', tags.length > 0);
            
            // Add remove listeners
            activeFiltersEl.querySelectorAll('.remove').forEach(el => {
                el.addEventListener('click', () => {
                    const col = el.dataset.col;
                    const val = el.dataset.val;
                    
                    if (val === '__all__') {
                        delete columnFilters[col];
                    } else if (columnFilters[col]) {
                        columnFilters[col].delete(val);
                        if (columnFilters[col].size === 0) delete columnFilters[col];
                    }
                    
                    applyFilters();
                    renderActiveFilters();
                });
            });
        }
        
        function applyFilters() {
            const search = document.getElementById('globalSearch').value.toLowerCase();
            
            filteredProducts = products.filter(p => {
                // Global search
                if (search) {
                    const match = columns.some(col => {
                        const val = String(p[col.key] || '').toLowerCase();
                        return val.includes(search);
                    });
                    if (!match) return false;
                }
                
                // Column filters
                for (const [colKey, values] of Object.entries(columnFilters)) {
                    const rawVal = p[colKey];
                    const pVal = (rawVal === null || rawVal === undefined || rawVal === '') ? '(Blank)' : String(rawVal).trim();
                    if (!values.has(pVal)) return false;
                }
                
                return true;
            });
            
            currentPage = 1;
            renderTable();
            updateRowCount();
        }
        
        function updateRowCount() {
            rowCount.textContent = filteredProducts.length + ' of ' + products.length + ' products';
        }
        
        function sortTable(col) {
            if (sortCol === col) {
                sortDir = sortDir === 'asc' ? 'desc' : 'asc';
            } else {
                sortCol = col;
                sortDir = 'asc';
            }
            
            filteredProducts.sort((a, b) => {
                let aVal = a[col];
                let bVal = b[col];
                
                if (typeof aVal === 'number' && typeof bVal === 'number') {
                    return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
                }
                
                aVal = String(aVal || '').toLowerCase();
                bVal = String(bVal || '').toLowerCase();
                const cmp = aVal.localeCompare(bVal);
                return sortDir === 'asc' ? cmp : -cmp;
            });
            
            renderTable();
        }
        
        function renderTable() {
            const start = (currentPage - 1) * pageSize;
            const pageData = filteredProducts.slice(start, start + pageSize);
            
            tableBody.innerHTML = pageData.map(p => {
                return '<tr>' + columns.map(col => {
                    if (!visibleColumns.has(col.key)) return '';
                    
                    const val = p[col.key];
                    let content = '';
                    let cls = '';
                    
                    switch (col.type) {
                        case 'image':
                            if (val && val.includes('scene7')) {
                                content = '<img class="img-thumb" src="' + val + '" onclick="showModal(this.src)" loading="lazy">';
                            } else {
                                content = '<div class="no-img">No img</div>';
                            }
                            break;
                        case 'badge':
                            const bc = val ? 'badge-' + String(val).toLowerCase() : '';
                            content = '<span class="badge ' + bc + '">' + (val || '-') + '</span>';
                            break;
                        case 'link':
                            cls = 'link-cell';
                            content = val ? '<a href="' + val + '" target="_blank">📄</a>' : '-';
                            break;
                        default:
                            content = val || '-';
                    }
                    
                    if (col.key === 'sku') cls = 'sku-cell';
                    if (col.key === 'color_code') { cls = 'color-code'; }
                    if (col.key === 'size' && val) content = '<span class="size-badge">' + val + '</span>';
                    
                    return '<td class="' + cls + '" style="display:' + (visibleColumns.has(col.key) ? 'table-cell' : 'none') + '">' + content + '</td>';
                }).join('') + '</tr>';
            }).join('');
            
            renderPagination();
        }
        
        function renderPagination() {
            const totalPages = Math.ceil(filteredProducts.length / pageSize);
            
            if (totalPages <= 1) {
                pagination.innerHTML = '';
                return;
            }
            
            let html = '<button class="page-btn" onclick="goPage(1)" ' + (currentPage === 1 ? 'disabled' : '') + '>«</button>';
            html += '<button class="page-btn" onclick="goPage(' + (currentPage - 1) + ')" ' + (currentPage === 1 ? 'disabled' : '') + '>‹</button>';
            
            const start = Math.max(1, currentPage - 2);
            const end = Math.min(totalPages, currentPage + 2);
            
            for (let i = start; i <= end; i++) {
                html += '<button class="page-btn ' + (i === currentPage ? 'active' : '') + '" onclick="goPage(' + i + ')">' + i + '</button>';
            }
            
            html += '<button class="page-btn" onclick="goPage(' + (currentPage + 1) + ')" ' + (currentPage === totalPages ? 'disabled' : '') + '>›</button>';
            html += '<button class="page-btn" onclick="goPage(' + totalPages + ')" ' + (currentPage === totalPages ? 'disabled' : '') + '>»</button>';
            
            pagination.innerHTML = html;
        }
        
        function goPage(page) {
            currentPage = page;
            renderTable();
            document.querySelector('.table-container').scrollTop = 0;
        }
        
        function showModal(src) {
            modalImage.src = src.replace('$PRODUCTIMAGE$', '') + '?wid=1200';
            modal.classList.add('active');
        }
        
        function buildColumnToggles() {
            document.getElementById('columnToggles').innerHTML = columns.map(col => 
                '<div class="column-toggle">' +
                    '<input type="checkbox" id="toggle-' + col.key + '" ' + (visibleColumns.has(col.key) ? 'checked' : '') + '>' +
                    '<label for="toggle-' + col.key + '">' + col.label + '</label>' +
                '</div>'
            ).join('');
            
            document.querySelectorAll('#columnToggles input').forEach(cb => {
                cb.addEventListener('change', () => {
                    const key = cb.id.replace('toggle-', '');
                    if (cb.checked) {
                        visibleColumns.add(key);
                    } else {
                        visibleColumns.delete(key);
                    }
                    
                    // Update header
                    document.querySelectorAll('th[data-col]').forEach(th => {
                        th.style.display = visibleColumns.has(th.dataset.col) ? '' : 'none';
                    });
                    
                    renderTable();
                });
            });
        }
        
        function exportCSV() {
            const visibleCols = columns.filter(c => visibleColumns.has(c.key) && c.type !== 'image');
            const headers = visibleCols.map(c => '"' + c.label + '"').join(',');
            const rows = filteredProducts.map(p => 
                visibleCols.map(c => {
                    let val = String(p[c.key] || '');
                    return '"' + val.replace(/"/g, '""') + '"';
                }).join(',')
            );
            
            const csv = '\\uFEFF' + headers + '\\n' + rows.join('\\n');
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'american_olean_export.csv';
            a.click();
            URL.revokeObjectURL(url);
        }
        
        // Start
        init();
    </script>
</body>
</html>`;

fs.writeFileSync(HTML_FILE, html);

console.log('✅ HTML created: ' + HTML_FILE);
console.log('📊 Columns: ' + columns.length);
console.log('🔍 Filterable: ' + columns.filter(c => c.filterable).length);
