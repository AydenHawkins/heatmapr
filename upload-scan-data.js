#!/usr/bin/env node

/**
 * Script to upload scan data from a JSON file to the server
 * Usage: node upload-scan-data.js <scan-file> <endpoint-api-key>
 */

const fs = require('fs');
const path = require('path');

const scanFile = process.argv[2];
const apiKey = process.argv[3];

if (!scanFile || !apiKey) {
  console.error('Usage: node upload-scan-data.js <scan-file> <endpoint-api-key>');
  console.error('Example: node upload-scan-data.js endpoint/samples/dataset/wlan1_2025-10-26_18-17-33_.json YOUR_API_KEY');
  process.exit(1);
}

if (!fs.existsSync(scanFile)) {
  console.error(`Error: File not found: ${scanFile}`);
  process.exit(1);
}

const scanData = JSON.parse(fs.readFileSync(scanFile, 'utf8'));

console.log(`Uploading scan data from: ${scanFile}`);
console.log(`Readings count: ${scanData.readings.length}`);
console.log(`Timestamp: ${scanData.timestamp}`);

// Upload to server
fetch('http://localhost:4000/api/scans', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': apiKey,
  },
  body: JSON.stringify(scanData),
})
  .then(async (res) => {
    if (!res.ok) {
      const error = await res.text();
      throw new Error(`HTTP ${res.status}: ${error}`);
    }
    return res.json();
  })
  .then((result) => {
    console.log('\n✓ Scan uploaded successfully!');
    console.log('Result:', JSON.stringify(result, null, 2));
  })
  .catch((error) => {
    console.error('\n✗ Error uploading scan:', error.message);
    process.exit(1);
  });
