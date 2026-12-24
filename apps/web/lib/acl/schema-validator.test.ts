import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { validateAclEntryJson } from './schema-validator';
import { getWorkspaceRoot } from '@/lib/paths';

test('upstream ACL example files pass JSON Schema validation', () => {
  const sample = {
    id: 'ACL-LEX-000001',
    schemaVersion: '1.0',
    entryType: 'word',
    lemma: {
      text: 'كِتاب',
      normalizedSearchKey: 'كتاب',
      language: 'ar',
      script: 'Arab',
      displayDiacritics: true,
    },
    forms: [
      {
        id: 'ACL-FRM-000001',
        text: 'كُتُب',
        formType: 'inflected',
        features: { number: 'plural', gender: 'masculine' },
      },
    ],
    partOfSpeech: ['noun'],
    morphology: [
      {
        analysisType: 'root_pattern',
        root: 'ك ت ب',
        pattern: 'فِعال',
        confidence: 0.98,
      },
    ],
    senses: [
      {
        id: 'ACL-SNS-000001',
        definition: {
          ar: 'مجموعة من الأوراق أو الصفحات المكتوبة أو المطبوعة.',
          en: 'A set of written or printed pages bound together.',
        },
        domains: ['publishing'],
        status: 'draft',
      },
    ],
    etymologies: [
      {
        classification: 'inherited_arabic',
        certainty: 'E1',
        sourceIds: [],
      },
    ],
    editorial: {
      status: 'draft',
      history: [{ status: 'draft', at: '2026-12-24T00:00:00Z' }],
    },
    metadata: {
      createdAt: '2026-12-24T00:00:00Z',
      updatedAt: '2026-12-24T00:00:00Z',
      language: 'ar',
      revision: 1,
    },
  };

  const res = validateAclEntryJson(sample);
  assert.equal(res.valid, true, JSON.stringify(res.errors));
  assert.ok(fs.existsSync(path.resolve(getWorkspaceRoot(), 'schemas/acl-entry.schema.json')));
});

test('invalid ACL entry JSON fails schema validation', () => {
  const bad = {
    id: 'INVALID-ID',
    schemaVersion: '1.0',
    entryType: 'word',
    senses: [],
  };
  const res = validateAclEntryJson(bad);
  assert.equal(res.valid, false);
  assert.ok(res.errors.length > 0);
});
