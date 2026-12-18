const fs = require('node:fs');
const { randomBytes } = require('node:crypto');
const { put } = require('@vercel/blob');
const { open } = require('../src/db');
const { seed } = require('../src/setup');

async function init() {
  fs.mkdirSync('data',{recursive:true});
  const users = Object.fromEntries(['admin','andi','sari'].map(name =>
    [name+'@ukm.test', randomBytes(18).toString('base64url')]));
  fs.writeFileSync('data/hosting.json', JSON.stringify(users,null,2), {flag:'wx',mode:0o600});
  const db = open('data/initial.sqlite');
  seed(db, users);
  db.close();
  await put('ukm.sqlite',fs.readFileSync('data/initial.sqlite'),{
    access:'private', addRandomSuffix:false, allowOverwrite:false
  });
}
init().catch(e => {console.error(e.name,e.message);process.exitCode=1});
