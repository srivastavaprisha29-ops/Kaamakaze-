import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./e2e',
  use:{baseURL:'http://127.0.0.1:3100',browserName:'chromium'},
  webServer:{command:'node server.mjs',url:'http://127.0.0.1:3100/api/status',env:{PORT:'3100',HOST:'127.0.0.1',OPENAI_API_KEY:'',KAAMAKAZE_AUTH_LOCAL:'1',NODE_ENV:'test'},reuseExistingServer:false},
  retries:0
});
