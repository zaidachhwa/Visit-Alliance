// pm2 config for both apps. From the project root on the VPS:
//   pm2 start ecosystem.config.cjs && pm2 save && pm2 startup
// After an update:  npm run setup && pm2 restart ecosystem.config.cjs
const path = require('node:path');

module.exports = {
  apps: [
    {
      name: 'visit-api',
      cwd: path.join(__dirname, 'server'),
      script: 'index.ts',
      interpreter: 'node', // Node 22.18+ runs .ts directly; stops pm2 reaching for ts-node
      env: { NODE_ENV: 'production' }, // port 5024 comes from API_PORT in .env.production
    },
    {
      name: 'visit-web',
      cwd: path.join(__dirname, 'web'),
      script: 'node_modules/next/dist/bin/next',
      args: 'start',
      env: { NODE_ENV: 'production', PORT: 3731 },
    },
  ],
};
