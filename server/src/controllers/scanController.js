const prisma = require('../db');
const fs = require('fs');
const path = require('path');

const SCANS_LOG = path.join(__dirname, '..', '..', 'data', 'scans.log');
// Temporary file-based storage for incoming scan records
function ensureLogDir() {
  fs.mkdirSync(path.dirname(SCANS_LOG), { recursive: true });
}

exports.ingestScan = (req, res) => {
  try {
    ensureLogDir();
    // TODO: refactor for database in future
    fs.appendFile(SCANS_LOG, JSON.stringify(req.body) + '\n', (err) => {
        if (err) {
        console.error('Failed to write scan record:', err);
        return res.status(500).json({ error: 'Failed to persist record' });
      }
      return res.status(202).json({ accepted: 1 });
    });
  } catch (error) {
    console.error('Error processing scan record:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};