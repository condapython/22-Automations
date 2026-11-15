import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readProjectFile } from '../helpers/artifact-loader.mjs';

describe('Tier 1 - Feature 8: $1.1M B2B Value Proposition & High-Ticket Pricing', () => {
  it('T1.8.1: Micro-SaaS pricing ($399/month) is eliminated from products catalog', () => {
    const content = readProjectFile('src/app/products/page.tsx');
    assert.ok(content, 'src/app/products/page.tsx must exist');
    assert.equal(
      content.includes('$399'),
      false,
      'Products page must not contain retail $399/month pricing'
    );
  });

  it('T1.8.2: Robot AI Training and Predictive Maintenance use project-quote B2B pricing', () => {
    const prodContent = readProjectFile('src/app/products/page.tsx') || '';
    assert.ok(prodContent.includes('Per-Cell Project Quote'), 'Robot AI Training must use per-cell project quotes');
    assert.ok(prodContent.includes('Plant Assessment / Annual Plan'), 'Predictive Maintenance must use assessment / annual plan pricing');
  });

  it('T1.8.3: IndusEye RS3 specifies Pilot Evaluation / Volume RFQ pricing model', () => {
    const prodContent = readProjectFile('src/app/products/page.tsx') || '';
    assert.ok(
      prodContent.toLowerCase().includes('pilot') || prodContent.toLowerCase().includes('rfq') || prodContent.toLowerCase().includes('evaluation'),
      'IndusEye RS3 must offer Evaluation Pilot or Volume RFQ pricing'
    );
  });

  it('T1.8.4: Contact form budget dropdown includes enterprise high-ticket tiers ($25k-$50k, $50k-$100k, $100k+)', () => {
    const contactContent = readProjectFile('src/app/contact/page.tsx');
    assert.ok(contactContent, 'src/app/contact/page.tsx must exist');
    assert.ok(
      contactContent.includes('25,000') || contactContent.includes('25k') || contactContent.includes('50,000'),
      'Contact form budget must include enterprise tiers ($25,000+)'
    );
    assert.ok(
      contactContent.includes('100,000') || contactContent.includes('100k'),
      'Contact form budget must include enterprise tiers ($100,000+)'
    );
  });

  it('T1.8.5: Contact form project selector includes B2B offerings (Pilot, Rollout, Robot AI Training)', () => {
    const contactContent = readProjectFile('src/app/contact/page.tsx');
    assert.ok(contactContent, 'src/app/contact/page.tsx must exist');
    assert.ok(
      contactContent.toLowerCase().includes('pilot') || contactContent.toLowerCase().includes('robot arm ai training') || contactContent.toLowerCase().includes('induseye'),
      'Contact form project selector must feature enterprise B2B options'
    );
  });
});
