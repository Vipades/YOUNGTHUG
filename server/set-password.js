'use strict';

/* Change le code d'accès admin : npm run admin:password */

const readline = require('node:readline/promises');
const { stdin, stdout } = require('node:process');
const auth = require('./auth');

(async () => {
  const rl = readline.createInterface({ input: stdin, output: stdout });
  try {
    const pin = await rl.question('Nouveau code admin (4 à 16 caractères) : ');
    auth.setPin(pin);
    stdout.write('Code mis à jour.\n');
  } catch (err) {
    console.error('Erreur :', err.message);
    process.exitCode = 1;
  } finally {
    rl.close();
  }
})();
