import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readProjectFile } from '../helpers/artifact-loader.mjs';

describe('Tier 2 - Boundary 5: Catalog Layout & Grid Balance', () => {
  it('T2.5.1: Products catalog defines exactly the three service offerings', () => {
    const content = readProjectFile('src/app/products/page.tsx');
    assert.ok(content, 'src/app/products/page.tsx must exist');
    assert.ok(content.includes('IndusEye RS3'), 'Must contain IndusEye RS3');
    assert.ok(content.includes('AI Training for 6-Axis Robot Arms'), 'Must contain Robot Arm AI Training');
    assert.ok(content.includes('Predictive Maintenance For Industries'), 'Must contain Predictive Maintenance');

    assert.equal(content.includes('Enterprise AI Training'), false);
    assert.equal(content.includes('AI-GEO Optimizations'), false);
    assert.equal(content.includes('Auto Spa POS'), false);
    assert.equal(content.includes('Email and SMS Marketing'), false);
  });

  it('T2.5.2: Products catalog layout uses a 3-column grid on large screens', () => {
    const content = readProjectFile('src/app/products/page.tsx');
    assert.ok(content.includes('md:grid-cols-2 lg:grid-cols-3'), 'Catalog should use a balanced 3-column grid');
  });

  it('T2.5.3: Catalog links direct user to valid in-app endpoints', () => {
    const content = readProjectFile('src/app/products/page.tsx');
    assert.ok(content.includes('/products/sensing-unit'), 'Hardware card must link to /products/sensing-unit');
    assert.ok(content.includes('/#ai-training'), 'Robot AI Training card must link to /#ai-training');
    assert.ok(content.includes('/#predictive-maintenance'), 'Predictive Maintenance card must link to /#predictive-maintenance');
    assert.ok(content.includes('/contact'), 'Catalog must offer a consultation link to /contact');
  });

  it('T2.5.4: Hardware product card emphasizes steam and false-trigger immunity', () => {
    const content = (readProjectFile('src/app/products/page.tsx') || '').toLowerCase();
    const hasHarshSpecs = content.includes('steam') || content.includes('false trigger') || content.includes('radar') || content.includes('holding force');
    assert.ok(hasHarshSpecs, 'IndusEye RS3 card must emphasize industrial environmental immunity');
  });

  it('T2.5.5: Catalog header and description reflect industrial automation scope', () => {
    const content = readProjectFile('src/app/products/page.tsx');
    assert.ok(content.includes('Hardware') || content.includes('Industrial'), 'Catalog header must reflect industrial scope');
  });
});
