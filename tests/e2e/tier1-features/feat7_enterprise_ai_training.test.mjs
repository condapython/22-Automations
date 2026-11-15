import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readProjectFile } from '../helpers/artifact-loader.mjs';

const combined = () =>
  ((readProjectFile('src/app/page.tsx') || '') + (readProjectFile('src/app/products/page.tsx') || '')).toLowerCase();

describe('Tier 1 - Feature 7: Robot Arm AI Training & Predictive Maintenance Services', () => {
  it('T1.7.1: AI Training targets 6-axis robot arms', () => {
    assert.ok(combined().includes('6-axis robot arm'), 'AI Training must target 6-axis robot arms');
  });

  it('T1.7.2: Robot AI Training covers welding jobs', () => {
    assert.ok(combined().includes('welding'), 'Robot AI Training must cover welding');
  });

  it('T1.7.3: Robot AI Training covers painting / coating jobs', () => {
    assert.ok(combined().includes('painting'), 'Robot AI Training must cover painting');
  });

  it('T1.7.4: Predictive Maintenance For Industries is offered as a service', () => {
    const c = combined();
    assert.ok(c.includes('predictive maintenance for industries'), 'Must offer Predictive Maintenance For Industries');
    assert.ok(c.includes('id="predictive-maintenance"'), 'Homepage must have a #predictive-maintenance section');
  });

  it('T1.7.5: Legacy corporate cohort training is removed', () => {
    const c = combined();
    assert.equal(c.includes('cohort'), false, 'Corporate cohort training must no longer be offered');
    assert.equal(c.includes('enterprise ai training'), false, 'Enterprise AI Training must be replaced');
  });
});
