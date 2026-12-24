'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import * as d3 from 'd3';
import {
  ArrowUpLeft,
  ArrowUpRight,
  Compass,
  Globe,
  MapPin,
  Search,
  Users,
} from 'lucide-react';
import { useApp } from '@/components/providers/app-providers';
import { Button } from '@/components/ui/button';
import {
  buildDialectHeatmapData,
  type DialectHeatmapMetric,
  type DialectRegionNode,
  type RegionalDbStats,
} from '@/lib/arabic/dialect-heatmap';
import type { TagDTO } from '@/lib/acl/types';
import { cn } from '@/lib/utils';

type TagWithCount = TagDTO & { entryCount: number };

interface DialectGeoHeatmapProps {
  tags: TagWithCount[];
  regionalStats: RegionalDbStats[];
  selectedCode?: string;
  onSelectRegion?: (code: string) => void;
}

export function DialectGeoHeatmap({
  tags,
  regionalStats,
  selectedCode: controlledCode,
  onSelectRegion,
}: DialectGeoHeatmapProps) {
  const { locale, dir, theme } = useApp();
  const [metric, setMetric] = useState<DialectHeatmapMetric>('dialect_atlas');
  const [internalSelected, setInternalSelected] = useState<string>('yemen');
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);

  const selectedCode = controlledCode ?? internalSelected;
  const selectRegion = (code: string) => {
    setInternalSelected(code);
    onSelectRegion?.(code);
  };

  const isDark = theme === 'dark';
  const OpenIcon = dir === 'rtl' ? ArrowUpLeft : ArrowUpRight;

  const heatmap = useMemo(
    () =>
      buildDialectHeatmapData({
        tags,
        regionalStats,
        metric,
      }),
    [tags, regionalStats, metric]
  );

  // Build D3 Mercator projection & SVG paths deterministically
  const cartography = useMemo(() => {
    const width = 820;
    const height = 410;

    const features = heatmap.regions.map((region) => ({
      type: 'Feature' as const,
      id: region.code,
      properties: { code: region.code },
      geometry: {
        type: 'Polygon' as const,
        coordinates: region.coordinates,
      },
    }));

    const featureCollection = {
      type: 'FeatureCollection' as const,
      features,
    };

    const projection = d3
      .geoMercator()
      .fitExtent(
        [
          [32, 24],
          [width - 32, height - 24],
        ],
        featureCollection as d3.GeoPermissibleObjects
      );

    const pathGen = d3.geoPath(projection);
    const graticuleGen = d3
      .geoGraticule()
      .extentMinor([
        [-20, 6],
        [62, 40],
      ])
      .stepMinor([8, 6]);
    const roundPathCoords = (pathStr: string) =>
      pathStr.replace(/-?\d+\.\d+/g, (num) => Number(num).toFixed(2));

    const graticulePath = roundPathCoords(pathGen(graticuleGen()) ?? '');

    const colorInterpolator = isDark
      ? d3.interpolateRgbBasis(['#29323e', '#996c35', '#d65e52'])
      : d3.interpolateRgbBasis(['#eadbc1', '#c7883f', '#8d2c26']);

    const zeroFill = isDark ? '#1a212b' : '#efe8da';

    const regionShapes = heatmap.regions.map((region, idx) => {
      const feature = features[idx];
      const dPath = roundPathCoords(pathGen(feature as d3.GeoPermissibleObjects) ?? '');
      const centroid = projection(region.centerLonLat) ?? [width / 2, height / 2];
      const fill =
        region.heatNormalized === 0
          ? zeroFill
          : colorInterpolator(region.heatNormalized);

      return {
        region,
        dPath,
        cx: Number(centroid[0].toFixed(2)),
        cy: Number(centroid[1].toFixed(2)),
        fill,
      };
    });

    const gradientStops = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      offset: `${t * 100}%`,
      color: colorInterpolator(t),
    }));

    return {
      width,
      height,
      graticulePath,
      regionShapes,
      gradientStops,
    };
  }, [heatmap.regions, isDark]);

  const activeRegion: DialectRegionNode = useMemo(() => {
    const focus = hoveredCode ?? selectedCode;
    return (
      heatmap.regions.find((r) => r.code === focus) ??
      heatmap.regions.find((r) => r.code === selectedCode) ??
      heatmap.regions[0]
    );
  }, [heatmap.regions, hoveredCode, selectedCode]);

  const inspectedRegion: DialectRegionNode = useMemo(
    () => heatmap.regions.find((r) => r.code === selectedCode) ?? heatmap.regions[0],
    [heatmap.regions, selectedCode]
  );

  return (
    <section
      dir={dir}
      data-testid="dialect-geo-heatmap"
      data-metric={metric}
      data-selected-region={inspectedRegion.code}
      aria-label={
        locale === 'ar'
          ? 'خريطة التوزيع الحراري الجغرافي للهجات العربية'
          : 'Interactive Regional Dialect Geographical Heatmap'
      }
      className="space-y-4"
    >
      {/* Controls & Metric Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-border pb-3">
        <div className="space-y-1">
          <p className="font-mono text-[11px] text-bronze tabular-nums">
            {locale === 'ar'
              ? `أطلس التوزيع الجغرافي · ${heatmap.regions.length} أقاليم لهجية · ${heatmap.totalAclAttestations} توثيقاً في ACL`
              : `GEOGRAPHICAL HEATMAP · ${heatmap.regions.length} DIALECT ZONES · ${heatmap.totalAclAttestations} ACL ATTESTATIONS`}
          </p>
          <h2 className="font-arabic-display text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
            <Globe className="h-5 w-5 text-primary shrink-0" />
            <span>
              {locale === 'ar'
                ? 'الخريطة الحرارية لتوزّع اللهجات العربية'
                : 'Regional Dialect Distribution Heatmap'}
            </span>
          </h2>
          <p className="text-xs text-muted-foreground max-w-2xl">
            {locale === 'ar'
              ? 'استكشف كثافة التنوعات اللهجية والظواهر الصوتية (كإبدال القاف وأدوات الاستفهام) أو قارن تغطية المداخل والصيغ الموثقة في المعجم عبر الأقاليم.'
              : 'Explore regional dialect diversity, phonological reflexes, and lexical isoglosses alongside live ACL indexed entry coverage.'}
          </p>
        </div>

        {/* Metric Switcher */}
        <div
          role="group"
          aria-label={locale === 'ar' ? 'مقياس الخريطة الحرارية' : 'Heatmap intensity metric'}
          className="inline-flex rounded-lg border border-border bg-muted/45 p-0.5 text-xs shrink-0 w-fit"
        >
          {(
            [
              [
                'dialect_atlas',
                locale === 'ar' ? 'كثافة التنوع اللهجي' : 'Dialect Diversity Index',
              ],
              [
                'acl_corpus',
                locale === 'ar' ? 'توثيقات المعجم (ACL)' : 'ACL Corpus Coverage',
              ],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMetric(key)}
              aria-pressed={metric === key}
              className={cn(
                'min-h-[36px] rounded-md px-3 py-1.5 font-medium transition-colors whitespace-nowrap',
                metric === key
                  ? 'bg-card text-foreground shadow-xs font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Map + Regional Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* D3 Cartographic Heatmap (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          <div className="rounded-xl border border-border/80 bg-card overflow-hidden relative">
            {/* Subtle Map Header Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-muted/25 px-4 py-2.5 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <Compass className="h-3.5 w-3.5 text-bronze shrink-0" />
                <span>
                  {locale === 'ar' ? activeRegion.labelAr : activeRegion.labelEn}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {metric === 'acl_corpus'
                    ? locale === 'ar'
                      ? `${activeRegion.aclTotalAttestations} توثيق ACL`
                      : `${activeRegion.aclTotalAttestations} ACL records`
                    : locale === 'ar'
                      ? `مؤشر التنوع ${activeRegion.atlasLexicalRichness}/100`
                      : `Diversity ${activeRegion.atlasLexicalRichness}/100`}
                </span>
              </span>
              <span className="font-mono text-[11px]">
                {locale === 'ar'
                  ? 'انقر أي إقليم لمعاينة الخصائص'
                  : 'Click a region to inspect isoglosses'}
              </span>
            </div>

            <svg
              viewBox={`0 0 ${cartography.width} ${cartography.height}`}
              className={cn(
                'w-full h-[270px] sm:h-[360px] lg:h-[400px] block select-none',
                isDark ? 'bg-[#0f1319]' : 'bg-[#f4f4f1]'
              )}
              style={{
                fontFamily:
                  'var(--font-ibm-plex-sans-arabic), "IBM Plex Sans Arabic", sans-serif',
              }}
              role="img"
              aria-label={
                locale === 'ar'
                  ? 'خريطة حرارية تفاعلية لأقاليم اللهجات العربية الثمانية'
                  : 'Interactive geographical heatmap of eight Arab dialect regions'
              }
            >
              {/* Geographic Graticule */}
              <path
                d={cartography.graticulePath}
                fill="none"
                stroke={isDark ? 'rgba(210,166,96,0.12)' : 'rgba(135,91,33,0.14)'}
                strokeWidth={0.75}
                strokeDasharray="2 3"
              />

              {/* Regional Polygons */}
              <g className="acl-geo-regions">
                {cartography.regionShapes.map(({ region, dPath, fill }) => {
                  const isSelected = region.code === inspectedRegion.code;
                  const isHovered = region.code === hoveredCode;
                  return (
                    <path
                      key={region.code}
                      d={dPath}
                      fill={fill}
                      fillOpacity={isSelected || isHovered ? 0.96 : 0.84}
                      stroke={
                        isSelected
                          ? isDark
                            ? '#faf6ee'
                            : '#16324c'
                          : isDark
                            ? '#334155'
                            : '#7c6b53'
                      }
                      strokeWidth={isSelected ? 2.4 : isHovered ? 1.8 : 1}
                      strokeDasharray={
                        metric === 'acl_corpus' && region.aclTotalAttestations === 0
                          ? '3 2.5'
                          : undefined
                      }
                      className="cursor-pointer transition-opacity duration-150 focus:outline-none"
                      tabIndex={0}
                      role="button"
                      aria-label={
                        locale === 'ar'
                          ? `${region.labelAr}: ${region.heatValue}`
                          : `${region.labelEn}: ${region.heatValue}`
                      }
                      aria-pressed={isSelected}
                      onClick={() => selectRegion(region.code)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          selectRegion(region.code);
                        }
                      }}
                      onMouseEnter={() => setHoveredCode(region.code)}
                      onMouseLeave={() => setHoveredCode(null)}
                    />
                  );
                })}
              </g>

              {/* Proportional Thermal Badges & Region Labels */}
              <g className="acl-geo-labels" pointerEvents="none">
                {cartography.regionShapes.map(({ region, cx, cy }) => {
                  const isSelected = region.code === inspectedRegion.code;
                  const radius =
                    metric === 'acl_corpus'
                      ? region.aclTotalAttestations > 0
                        ? 17
                        : 12
                      : 11 + region.heatNormalized * 6;
                  const labelText = locale === 'ar' ? region.labelAr.split(' (')[0] : region.labelEn;
                  return (
                    <g key={`label-${region.code}`} transform={`translate(${cx},${cy})`}>
                      {/* Outer thermal halo */}
                      {region.heatNormalized > 0 && (
                        <circle
                          r={radius + 5}
                          fill={isDark ? '#d2a660' : '#8d2c26'}
                          fillOpacity={isSelected ? 0.28 : 0.14}
                        />
                      )}
                      <circle
                        r={radius}
                        fill={
                          isSelected
                            ? isDark
                              ? '#d2a660'
                              : '#16324c'
                            : isDark
                              ? '#16202b'
                              : '#fffdfa'
                        }
                        stroke={
                          isSelected
                            ? isDark
                              ? '#faf6ee'
                              : '#875b21'
                            : isDark
                              ? '#94a3b8'
                              : '#875b21'
                        }
                        strokeWidth={isSelected ? 2 : 1.2}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={10.5}
                        fontWeight={700}
                        fill={
                          isSelected
                            ? isDark
                              ? '#111827'
                              : '#faf6ee'
                            : isDark
                              ? '#f1eadc'
                              : '#1c1611'
                        }
                      >
                        {region.heatValue}
                      </text>
                      <text
                        textAnchor="middle"
                        y={radius + 13}
                        fontSize={10.5}
                        fontWeight={isSelected ? 700 : 600}
                        fill={isDark ? '#f0e9db' : '#1c1611'}
                        stroke={isDark ? '#0f161f' : '#f3ede0'}
                        strokeWidth={3.2}
                        paintOrder="stroke"
                      >
                        {labelText}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Continuous Thermal Scale Legend */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-card px-3.5 py-2 text-[11px] text-muted-foreground">
              <div className="flex items-center gap-2">
                <span>{locale === 'ar' ? 'منخفض' : 'Low'}</span>
                <svg width="128" height="10" className="rounded overflow-hidden border border-border/70">
                  <defs>
                    <linearGradient id="acl-dialect-heat-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                      {cartography.gradientStops.map((s) => (
                        <stop key={s.offset} offset={s.offset} stopColor={s.color} />
                      ))}
                    </linearGradient>
                  </defs>
                  <rect width="128" height="10" fill="url(#acl-dialect-heat-grad)" />
                </svg>
                <span className="font-mono tabular-nums">
                  {locale === 'ar'
                    ? `ذروة (${heatmap.maxHeatValue})`
                    : `Peak (${heatmap.maxHeatValue})`}
                </span>
              </div>
              <span className="text-[10px] font-mono tabular-nums">
                {locale === 'ar'
                  ? `إجمالي المتحدثين التقريبي: ~${heatmap.totalEstimatedSpeakers} مليون`
                  : `Est. speaker footprint: ~${heatmap.totalEstimatedSpeakers}M`}
              </span>
            </div>
          </div>

          {/* Quick-Select Region Strip */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar touch-pan-x"
            role="list"
            aria-label={locale === 'ar' ? 'اختيار سريع للأقاليم اللهجية' : 'Quick select dialect regions'}
          >
            {heatmap.regions.map((r) => {
              const active = r.code === inspectedRegion.code;
              return (
                <button
                  key={r.code}
                  type="button"
                  onClick={() => selectRegion(r.code)}
                  aria-pressed={active}
                  className={cn(
                    'shrink-0 min-h-[36px] inline-flex items-center gap-2 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap',
                    active
                      ? 'border-primary bg-primary text-primary-foreground font-semibold'
                      : 'border-border bg-card text-foreground hover:border-primary/40'
                  )}
                >
                  <span>{locale === 'ar' ? r.labelAr.split(' (')[0] : r.labelEn}</span>
                  <span
                    className={cn(
                      'font-mono text-[10px] tabular-nums',
                      active ? 'text-primary-foreground/85' : 'text-muted-foreground'
                    )}
                  >
                    {r.heatValue}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Regional Dialectology Inspector Panel (4 cols) */}
        <aside
          data-testid="dialect-region-inspector"
          className="lg:col-span-4 rounded-lg border border-border bg-card p-5 flex flex-col justify-between gap-4"
        >
          <div className="space-y-4">
            <div className="space-y-1 border-b border-border pb-3">
              <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1 font-semibold text-bronze">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>
                    {locale === 'ar' ? 'بطاقة الإقليم اللهجي' : 'Regional Dialect Profile'}
                  </span>
                </span>
                <span dir="ltr" className="font-mono text-[10px]">
                  {inspectedRegion.code}
                </span>
              </div>

              <h3 className="font-arabic-display text-2xl font-bold leading-snug text-foreground pt-1">
                {locale === 'ar' ? inspectedRegion.labelAr : inspectedRegion.labelEn}
              </h3>
              <p className="text-xs text-muted-foreground">
                {locale === 'ar' ? inspectedRegion.labelEn : inspectedRegion.labelAr}
              </p>
            </div>

            {/* Key Metrics Row (unboxed, clean hairline grid) */}
            <div className="grid grid-cols-3 gap-2 border-b border-border/70 pb-3 text-center">
              <div>
                <p className="font-mono text-base font-bold text-foreground tabular-nums">
                  {inspectedRegion.aclEntryCount}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {locale === 'ar' ? 'مداخل ACL' : 'ACL Entries'}
                </p>
              </div>
              <div>
                <p className="font-mono text-base font-bold text-foreground tabular-nums">
                  {inspectedRegion.aclFormCount}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {locale === 'ar' ? 'صيغ إقليمية' : 'Regional Forms'}
                </p>
              </div>
              <div>
                <p className="font-mono text-base font-bold text-bronze tabular-nums">
                  ~{inspectedRegion.estimatedSpeakersMillions}M
                </p>
                <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-0.5">
                  <Users className="h-2.5 w-2.5" />
                  <span>{locale === 'ar' ? 'متحدث' : 'Speakers'}</span>
                </p>
              </div>
            </div>

            {/* Phonological & Syntactic Isoglosses */}
            <dl className="space-y-2.5 text-xs">
              <div>
                <dt className="text-[11px] font-semibold text-muted-foreground">
                  {locale === 'ar' ? 'أبرز التنوعات الفرعية' : 'Major Sub-Varieties'}
                </dt>
                <dd className="text-foreground leading-relaxed mt-0.5">
                  {locale === 'ar'
                    ? inspectedRegion.subDialectsAr
                    : inspectedRegion.subDialectsEn}
                </dd>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <dt className="text-[11px] font-semibold text-muted-foreground">
                    {locale === 'ar' ? 'نطق القاف (ق)' : '*Qāf* Phonetic Reflex'}
                  </dt>
                  <dd dir="ltr" className="font-mono text-foreground font-semibold mt-0.5 text-start">
                    {inspectedRegion.qafReflex}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold text-muted-foreground">
                    {locale === 'ar' ? 'صيغة النفي' : 'Negation Pattern'}
                  </dt>
                  <dd className="text-foreground font-medium mt-0.5">
                    {inspectedRegion.negationPattern}
                  </dd>
                </div>
              </div>

              <div>
                <dt className="text-[11px] font-semibold text-muted-foreground">
                  {locale === 'ar' ? 'أدوات الاستفهام المميزة' : 'Signature Interrogatives'}
                </dt>
                <dd className="font-arabic-display text-base font-bold text-primary mt-0.5">
                  {inspectedRegion.interrogativeSample}
                </dd>
              </div>
            </dl>

            {/* Representative Dialect Lexemes */}
            <div className="space-y-1.5 pt-2 border-t border-border/70">
              <p className="text-[11px] font-semibold text-muted-foreground">
                {locale === 'ar' ? 'ألفاظ إقليمية شائعة' : 'Representative Regional Lexemes'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {inspectedRegion.representativeLexemes.map((lex) => (
                  <Link
                    key={lex}
                    href={`/search?q=${encodeURIComponent(lex)}`}
                    className="inline-flex min-h-[32px] items-center rounded-md border border-border bg-background/70 px-2.5 font-arabic-display text-sm font-semibold text-foreground hover:border-primary/50 hover:text-primary transition-colors"
                  >
                    {lex}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {inspectedRegion.hasAclTag ? (
            <Button asChild size="sm" className="w-full h-10 text-xs font-semibold">
              <Link href={`/search?region=${encodeURIComponent(inspectedRegion.code)}`}>
                <Search className="h-3.5 w-3.5" />
                <span>
                  {locale === 'ar'
                    ? `استعراض مداخل ${inspectedRegion.labelAr} (${inspectedRegion.aclEntryCount})`
                    : `Browse ${inspectedRegion.labelEn} Entries (${inspectedRegion.aclEntryCount})`}
                </span>
                <OpenIcon className="h-3.5 w-3.5 shrink-0" />
              </Link>
            </Button>
          ) : (
            <Button asChild variant="outline" size="sm" className="w-full h-10 text-xs font-semibold">
              <Link href={`/search?q=${encodeURIComponent(inspectedRegion.representativeLexemes[0] ?? '')}`}>
                <Search className="h-3.5 w-3.5" />
                <span>
                  {locale === 'ar'
                    ? 'البحث عن شواهد هذا الإقليم'
                    : 'Search Lexicon for Regional Forms'}
                </span>
                <OpenIcon className="h-3.5 w-3.5 shrink-0" />
              </Link>
            </Button>
          )}
        </aside>
      </div>
    </section>
  );
}
