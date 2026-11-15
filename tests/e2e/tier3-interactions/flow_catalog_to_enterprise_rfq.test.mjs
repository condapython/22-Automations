import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readProjectFile } from '../helpers/artifact-loader.mjs';

describe('Tier 3 - Interaction Flow 3: Products Catalog 3-Column Grid -> Offering Detail -> RFQ', () => {
  it('Verifies complete catalog journey and three-service focus', () => {
    const catalog = readProjectFile('src/app/products/page.tsx');
    assert.ok(catalog, 'Products catalog page must exist');

    // 1. Exactly the 3 service offerings
    assert.ok(catalog.includes('IndusEye RS3'), 'Must contain IndusEye RS3');
    assert.ok(catalog.includes('AI Training for 6-Axis Robot Arms'), 'Must contain Robot Arm AI Training');
    assert.ok(catalog.includes('Predictive Maintenance For Industries'), 'Must contain Predictive Maintenance');

    // 2. No legacy offerings
    assert.equal(catalog.includes('Enterprise AI Training'), false);
    assert.equal(catalog.includes('AI-GEO Optimizations'), false);
    assert.equal(catalog.includes('Auto Spa POS'), false);
    assert.equal(catalog.includes('Email and SMS Marketing'), false);

    // 3. Balanced 3-column layout
    assert.ok(catalog.includes('md:grid-cols-2 lg:grid-cols-3'), 'Catalog must use a balanced 3-column grid layout');

    // 4. Cards link to their detail sections
    assert.ok(catalog.includes('/products/sensing-unit'), 'Card must link to /products/sensing-unit');
    assert.ok(catalog.includes('/#ai-training'), 'Robot AI Training card must link to homepage section');
    assert.ok(catalog.includes('/#predictive-maintenance'), 'Predictive Maintenance card must link to homepage section');

    // 5. Homepage sections exist for those anchors
    const home = readProjectFile('src/app/page.tsx') || '';
    assert.ok(home.includes('id="ai-training"'), 'Homepage must have #ai-training section');
    assert.ok(home.includes('id="predictive-maintenance"'), 'Homepage must have #predictive-maintenance section');

    // 6. Contact RFQ offers both new services
    const contact = readProjectFile('src/app/contact/page.tsx') || '';
    assert.ok(catalog.includes('/contact'), 'Catalog must link to /contact');
    assert.ok(contact.includes('Robot Arm AI Training'), 'Contact form must offer Robot Arm AI Training');
    assert.ok(contact.includes('Predictive Maintenance'), 'Contact form must offer Predictive Maintenance');
  });
});
