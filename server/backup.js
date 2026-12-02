'use strict';

/* Sauvegarde complète : node server/backup.js > youngthug-backup.json */

const data = require('./db');
const payload = data.getPayload();
process.stdout.write(JSON.stringify(payload, null, 2) + '\n');
