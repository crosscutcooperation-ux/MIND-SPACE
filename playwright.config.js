import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests',use:{channel:'chromium',viewport:{width:1440,height:1000}},timeout:30000});
