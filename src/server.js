const { localDb } = require('./setup');
const { createApp } = require('./app');

const port = Number(process.env.PORT || 3000);
createApp(localDb()).listen(port, '127.0.0.1', () => {
  console.log('API UKM berjalan di http://127.0.0.1:' + port);
});
