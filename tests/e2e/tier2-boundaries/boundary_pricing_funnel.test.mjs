import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readProjectFile } from '../helpers/artifact-loader.mjs';

describe('Tier 2 - Boundary 6: B2B Pricing Funnel Constraints', () => {
  it('T2.6.1: Zero micro-SaaS monthly rates ($399, $299, $199) in products or homepage', () => {
    const prod = readProjectFile('src/app/products/page.tsx') || '';
    const home = readProjectFile('src/app/page.tsx') || '';
    const combined = prod + home;
    assert.equal(combined.includes('$399'), false, 'Should not contain $399');
    assert.equal(combined.includes('$299'), false, 'Should not contain $299');
    assert.equal(combined.includes('$199'), false, 'Should not contain $199');
  });

  it('T2.6.2: Robot AI Training is quoted per project, not sold as a retail price', () => {
    const prod = readProjectFile('src/app/products/page.tsx') || '';
    assert.ok(prod.includes('Per-Cell Project Quote'), 'Robot AI Training must be quoted per robot cell');
  });

  it('T2.6.3: Contact budget dropdown options do not contain micro-budget options (<$5,000)', () => {
    const contact = readProjectFile('src/app/contact/page.tsx') || '';
    assert.equal(contact.includes('<$5,000'), false, 'Should not have micro-budget option <$5,000');
    assert.equal(contact.includes('Under $5k'), false, 'Should not have Under $5k option');
  });

  it('T2.6.4: Highest budget tier supports high-ticket multi-bay rollouts ($100,000+)', () => {
    const contact = readProjectFile('src/app/contact/page.tsx') || '';
    assert.ok(
      contact.includes('100,000') || contact.includes('100k') || contact.includes('250,000'),
      'Contact budget selector must include $100k+ tier for high-ticket rollouts'
    );
  });

  it('T2.6.5: Hardware sensing pilot modal specifies volume pricing / RFQ rather than consumer retail buy button', () => {
    const hw = readProjectFile('src/components/products/HardwareSensingProduct.tsx') || '';
    assert.ok(
      hw.includes('Pilot') || hw.includes('RFQ') || hw.includes('Consultation') || hw.includes('Enquiry'),
      'Hardware unit must use pilot / RFQ engagement model'
    );
    assert.equal(
      hw.includes('Add to Cart'),
      false,
      'Hardware unit should not have retail "Add to Cart" consumer button'
    );
  });
});
