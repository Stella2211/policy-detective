#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const wranglerJsonPath = join(__dirname, '../dist/server/wrangler.json');

// Read the generated wrangler.json
const config = JSON.parse(readFileSync(wranglerJsonPath, 'utf-8'));

// Read the original wrangler.jsonc to get production settings
const originalConfig = JSON.parse(
  readFileSync(join(__dirname, '../wrangler.jsonc'), 'utf-8')
    .replace(/\/\*[\s\S]*?\*\//g, '') // Remove block comments
    .replace(/\/\/.*/g, '') // Remove line comments
);

// Apply production environment settings
if (originalConfig.env?.production) {
  const prodConfig = originalConfig.env.production;

  // Update name
  if (prodConfig.name) {
    config.name = prodConfig.name;
  }

  // Update routes
  if (prodConfig.routes) {
    config.routes = prodConfig.routes;
  }

  // Update vars
  if (prodConfig.vars) {
    config.vars = { ...config.vars, ...prodConfig.vars };
  }
}

// Write the updated config
writeFileSync(wranglerJsonPath, JSON.stringify(config, null, 2));

console.log('✅ Updated wrangler.json for production deployment');
console.log(`   - Name: ${config.name}`);
console.log(`   - Routes: ${JSON.stringify(config.routes)}`);
console.log(`   - Environment: ${config.vars.ENVIRONMENT}`);
