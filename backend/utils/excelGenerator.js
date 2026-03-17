const ExcelJS = require('exceljs');
const path = require('path');
const fs   = require('fs');

/**
 * Generate a styled Excel (.xlsx) file from a data array.
 * @param {Array}  data     - Array of row objects
 * @param {string} filename - Base name (no extension)
 * @param {Array}  headers  - Column header labels (in order matching data keys)
 * @returns {string} Absolute path to the generated file
 */
const generateExcel = async (data, filename, headers) => {
  const wb = new ExcelJS.Workbook();
  wb.creator  = 'BillMaster Pro';
  wb.created  = new Date();
  wb.modified = new Date();

  const ws = wb.addWorksheet(filename, {
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true },
  });

  const keys = data.length ? Object.keys(data[0]) : headers.map((_, i) => String(i));

  // Column definitions
  ws.columns = headers.map((h, i) => ({
    header: h,
    key:    keys[i] || String(i),
    width:  Math.max(h.length + 4, 15),
  }));

  // Style header row
  const headerRow = ws.getRow(1);
  headerRow.height = 30;
  headerRow.eachCell(cell => {
    cell.font      = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11, name: 'Calibri' };
    cell.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border    = { bottom: { style: 'medium', color: { argb: 'FF0D2137' } } };
  });

  // Data rows
  data.forEach((rowData, idx) => {
    const row   = ws.addRow(keys.map(k => rowData[k] ?? ''));
    row.height  = 22;
    const isEven = idx % 2 === 0;
    row.eachCell(cell => {
      cell.fill = {
        type: 'pattern', pattern: 'solid',
        fgColor: { argb: isEven ? 'FFF4F6F9' : 'FFFFFFFF' },
      };
      cell.alignment = { vertical: 'middle' };
      cell.font = { name: 'Calibri', size: 10 };
      cell.border = {
        bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      };

      // Auto-format numbers
      if (typeof cell.value === 'number') {
        cell.numFmt = '#,##0.00';
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
      }
    });
  });

  // Summary row
  ws.addRow([]);
  const totalRow = ws.addRow([`Total Records: ${data.length}`, ...new Array(headers.length - 1).fill('')]);
  totalRow.getCell(1).font  = { bold: true, name: 'Calibri', size: 11, color: { argb: 'FF1E3A5F' } };
  totalRow.getCell(1).fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8EEF7' } };
  totalRow.height = 24;

  // Freeze header
  ws.views = [{ state: 'frozen', ySplit: 1 }];

  // Auto-filter
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };

  // Write file
  const outDir = path.join(__dirname, '../storage/reports');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const filePath = path.join(outDir, `${filename}_${Date.now()}.xlsx`);
  await wb.xlsx.writeFile(filePath);
  return filePath;
};

module.exports = { generateExcel };
