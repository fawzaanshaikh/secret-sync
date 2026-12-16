import { test, expect } from 'vitest';
import { parseEnvFile, parseCsvFile, parseImportFile } from './importFile.js';

test('parseEnvFile skips comments, blank lines, and lines without =', () => {
  const text = [
    '# a comment',
    '',
    'FOO=bar',
    'MALFORMED_NO_EQUALS',
    'QUOTED="hello world"',
    "SINGLE_QUOTED='val'",
    'SPACED  =  value with spaces  ',
  ].join('\n');

  expect(parseEnvFile(text)).toEqual([
    { key: 'FOO', value: 'bar' },
    { key: 'QUOTED', value: 'hello world' },
    { key: 'SINGLE_QUOTED', value: 'val' },
    { key: 'SPACED', value: 'value with spaces' },
  ]);
});

test('parseEnvFile keeps the first = for values that contain one', () => {
  expect(parseEnvFile('CONN_STRING=host=localhost;port=5432')).toEqual([
    { key: 'CONN_STRING', value: 'host=localhost;port=5432' },
  ]);
});

test('parseCsvFile reads key/value columns regardless of order', () => {
  const text = 'value,key\nlocalhost,DB_HOST\n5432,DB_PORT';
  expect(parseCsvFile(text)).toEqual([
    { key: 'DB_HOST', value: 'localhost' },
    { key: 'DB_PORT', value: '5432' },
  ]);
});

test('parseCsvFile handles quoted fields with embedded commas and quotes', () => {
  const text = 'key,value\nGREETING,"hello, ""world"""';
  expect(parseCsvFile(text)).toEqual([{ key: 'GREETING', value: 'hello, "world"' }]);
});

test('parseCsvFile throws without key/value headers', () => {
  expect(() => parseCsvFile('name,env\nfoo,bar')).toThrow(/key.*value/i);
});

test('parseImportFile dispatches on file extension', () => {
  expect(parseImportFile('vars.env', 'FOO=bar')).toEqual([{ key: 'FOO', value: 'bar' }]);
  expect(parseImportFile('vars.CSV', 'key,value\nFOO,bar')).toEqual([{ key: 'FOO', value: 'bar' }]);
});
