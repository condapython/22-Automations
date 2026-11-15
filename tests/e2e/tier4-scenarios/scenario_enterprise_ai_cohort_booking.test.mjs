import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readProjectFile } from '../helpers/artifact-loader.mjs';
import { validateContactForm } from '../helpers/validation-engine.mjs';

describe('Tier 4 - Scenario 2: Robot Welding Cell AI Training Inquiry', () => {
  it('Simulates a plant manager scoping AI training for a 6-axis welding and painting line', () => {
    // 1. Plant manager evaluates Robot AI Training on homepage & products page
    const combined = (readProjectFile('src/app/page.tsx') || '') + (readProjectFile('src/app/products/page.tsx') || '');
    assert.ok(combined.includes('6-Axis Robot Arms'), 'Must feature AI Training for 6-Axis Robot Arms');
    assert.ok(combined.toLowerCase().includes('welding'), 'Must cover welding');
    assert.ok(combined.toLowerCase().includes('painting'), 'Must cover painting');

    // 2. Plant manager selects a robot welding requirement on the contact form
    const contact = readProjectFile('src/app/contact/page.tsx') || '';
    assert.ok(contact.includes('value="robot-ai-welding"'), 'Contact form must offer a robot welding cell option');
    assert.ok(contact.includes('value="robot-ai-painting"'), 'Contact form must offer a robot painting cell option');

    // 3. Plant manager submits the inquiry
    const inquiry = {
      name: 'Victoria Hawthorne',
      company: 'Northfield Metal Fabrication',
      email: 'vhawthorne@northfield-fab.com',
      budget: '50k-100k',
      project: 'robot-ai-welding',
      message: 'We run two 6-axis welding cells and one paint booth. Need seam-tracking AI for MIG welds and automatic spray path planning for powder coating.',
      company_website_url: '',
      form_timestamp: Date.now() - 10000 // 10 seconds dwell time
    };

    const result = validateContactForm(inquiry);
    assert.equal(result.success, true, 'Robot cell AI training inquiry must pass validation');
  });
});
