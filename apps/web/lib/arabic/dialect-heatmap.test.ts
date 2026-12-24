import test from 'node:test';
import assert from 'node:assert/strict';
import { ARAB_DIALECT_GEO_REGIONS, buildDialectHeatmapData } from './dialect-heatmap';
import type { TagDTO } from '@/lib/acl/types';

const MOCK_TAGS: Array<TagDTO & { entryCount: number }> = [
  {
    id: 'r-yemen',
    vocabulary: 'region',
    code: 'yemen',
    labelAr: 'اليمن',
    labelEn: 'Yemen',
    descriptionAr: 'الجمهورية اليمنية',
    descriptionEn: 'Republic of Yemen',
    entryCount: 1,
  },
  {
    id: 'r-sa',
    vocabulary: 'region',
    code: 'saudi_arabia',
    labelAr: 'السعودية / الجزيرة العربية',
    labelEn: 'Arabian Peninsula',
    descriptionAr: 'المملكة العربية السعودية والجزيرة العربية',
    descriptionEn: null,
    entryCount: 1,
  },
];

test('buildDialectHeatmapData merges ACL region stats into 8 Arab dialect macro-regions', () => {
  const atlas = buildDialectHeatmapData({
    tags: MOCK_TAGS,
    regionalStats: [
      { regionCode: 'yemen', entryCount: 1, formCount: 1, pronunciationCount: 0 },
      { regionCode: 'saudi_arabia', entryCount: 1, formCount: 1, pronunciationCount: 0 },
    ],
    metric: 'dialect_atlas',
  });

  assert.equal(atlas.regions.length, ARAB_DIALECT_GEO_REGIONS.length);
  assert.equal(atlas.regions.length, 8);
  assert.equal(atlas.totalAclAttestations, 4);

  const yemen = atlas.regions.find((r) => r.code === 'yemen');
  assert.ok(yemen);
  assert.equal(yemen.aclEntryCount, 1);
  assert.equal(yemen.aclFormCount, 1);
  assert.equal(yemen.aclTotalAttestations, 2);
  assert.equal(yemen.heatNormalized, 1);

  const aclView = buildDialectHeatmapData({
    tags: MOCK_TAGS,
    regionalStats: [
      { regionCode: 'yemen', entryCount: 1, formCount: 1, pronunciationCount: 0 },
      { regionCode: 'saudi_arabia', entryCount: 1, formCount: 1, pronunciationCount: 0 },
    ],
    metric: 'acl_corpus',
  });

  const egyptAcl = aclView.regions.find((r) => r.code === 'egypt');
  assert.equal(egyptAcl?.heatValue, 0);
  assert.equal(egyptAcl?.heatNormalized, 0);
});
