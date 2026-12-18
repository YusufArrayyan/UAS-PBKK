const { get, put, BlobPreconditionFailedError } = require('@vercel/blob');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const { open } = require('../src/db');
const { createApp } = require('../src/app');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  const file = '/tmp/' + randomUUID() + '.sqlite';
  let db;
  const finish = res.end.bind(res);
  try {
    const snapshot = await get('ukm.sqlite', {access:'private', useCache:false});
    if (!snapshot?.stream) throw new Error('Database belum siap');
    fs.writeFileSync(file, Buffer.from(await new Response(snapshot.stream).arrayBuffer()), {mode:0o600});
    db = open(file);
    const changes = () => db.prepare('SELECT total_changes() AS n').get().n;
    const before = changes();
    // Hold the response until the conditional write succeeds.
    const args = await new Promise(resolve => {
      res.end = (...args) => { resolve(args); return res; };
      createApp(db)(req,res);
    });
    const changed = changes() !== before;
    db.close();
    db = null;
    if (changed) {
      await put('ukm.sqlite', fs.readFileSync(file), {
        // GET can return a weak HTTP tag for compressed delivery.
        access:'private', addRandomSuffix:false, allowOverwrite:true, ifMatch:snapshot.blob.etag.replace(/^W\//,'')
      });
    }
    finish(...args);
  } catch (e) {
    const conflict = e instanceof BlobPreconditionFailedError;
    console.error(e.name, e.message);
    for (const key of ['Content-Length','ETag','Set-Cookie']) res.removeHeader(key);
    res.statusCode = conflict ? 409 : 503;
    res.setHeader('Content-Type','application/json');
    finish(JSON.stringify({error:conflict ? 'Data berubah, silakan coba lagi.' : 'Penyimpanan belum tersedia.'}));
  } finally {
    db?.close();
    fs.rmSync(file,{force:true});
  }
};
