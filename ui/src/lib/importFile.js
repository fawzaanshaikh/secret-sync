// Parses .env / .csv file contents into { key, value } pairs for the env var
// import feature. Pure functions, kept separate from EnvVarEditor so they're
// testable without rendering a component or touching FileReader.

export function parseEnvFile(text) {
  const entries = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const eq = line.indexOf('=');
    if (eq === -1) continue;

    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    }

    if (key) entries.push({ key, value });
  }
  return entries;
}

// Minimal RFC 4180-ish parser: handles quoted fields, escaped "" quotes, and
// commas/newlines inside quotes. Good enough for a key,value export/import,
// not a general-purpose CSV library.
function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

// Requires a header row with "key" and "value" columns (case-insensitive,
// any order, extra columns ignored).
export function parseCsvFile(text) {
  const rows = parseCsvRows(text);
  if (rows.length === 0) return [];

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const keyIdx = header.indexOf('key');
  const valueIdx = header.indexOf('value');
  if (keyIdx === -1 || valueIdx === -1) {
    throw new Error('CSV must have a header row with "key" and "value" columns');
  }

  const entries = [];
  for (const row of rows.slice(1)) {
    const key = (row[keyIdx] ?? '').trim();
    const value = (row[valueIdx] ?? '').trim();
    if (key) entries.push({ key, value });
  }
  return entries;
}

export function parseImportFile(filename, text) {
  return filename.toLowerCase().endsWith('.csv') ? parseCsvFile(text) : parseEnvFile(text);
}
