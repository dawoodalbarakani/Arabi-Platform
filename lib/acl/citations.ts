import type { EntryDetailDTO } from './types';

export type CitationFormat = 'bibtex' | 'apa' | 'chicago' | 'ris';

export interface CitationBundle {
  citeKey: string;
  bibtex: string;
  apa: string;
  chicago: string;
  ris: string;
  year: number;
  accessedIso: string;
  accessedReadableEn: string;
  entryUrl: string;
}

function escapeBibtex(value: string): string {
  return value
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([&%$#_{}])/g, '\\$1')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}');
}

function formatReadableDateEn(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate.slice(0, 10);
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function buildCiteKey(entry: EntryDetailDTO, year: number): string {
  const cleanedId = entry.publicId.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
  return `acl${year}_${cleanedId}`;
}

export function buildEntryCitations(
  entry: EntryDetailDTO,
  options?: { baseUrl?: string; accessedDate?: Date }
): CitationBundle {
  const accessed = options?.accessedDate ?? new Date();
  const accessedIso = accessed.toISOString().slice(0, 10);
  const accessedReadableEn = formatReadableDateEn(accessedIso);

  const updatedYear = Number(entry.updatedAt?.slice(0, 4));
  const year = Number.isFinite(updatedYear) && updatedYear >= 2000 ? updatedYear : accessed.getUTCFullYear();
  const baseUrl = (options?.baseUrl ?? 'https://arabic-comprehensive-lexicon.org').replace(/\/+$/, '');
  const entryUrl = `${baseUrl}/entry/${encodeURIComponent(entry.publicId)}`;

  const lemmaOriginal = entry.lemma.textOriginal;
  const translit = entry.lemma.transliteration?.trim() || null;
  const rootText = entry.roots[0]?.rootText ?? null;
  const citeKey = buildCiteKey(entry, year);

  const titlePart = translit ? `${lemmaOriginal} (${translit})` : lemmaOriginal;
  const noteParts = [
    `Entry ID: ${entry.publicId}`,
    `Version: ${entry.versionNo}`,
    rootText ? `Root: ${rootText}` : null,
    entry.isDemo ? 'Demonstration record' : null,
  ].filter(Boolean);

  const bibtexLines = [
    `@inreference{${citeKey},`,
    `  author       = {{Arabic Comprehensive Lexicon Editorial Council}},`,
    `  title        = {${escapeBibtex(titlePart)}},`,
    `  booktitle    = {Arabic Comprehensive Lexicon (ACL)},`,
    `  edition      = {ACL-ENTRY v1.0, revision ${entry.versionNo}},`,
    `  year         = {${year}},`,
    `  url          = {${entryUrl}},`,
    `  urldate      = {${accessedIso}},`,
    `  note         = {${escapeBibtex(noteParts.join('; '))}},`,
    `}`,
  ];

  const apa = `Arabic Comprehensive Lexicon Editorial Council. (${year}). ${titlePart} [${entry.publicId}, Version ${entry.versionNo}]. In Arabic Comprehensive Lexicon (ACL v1.0). Retrieved ${accessedReadableEn}, from ${entryUrl}`;

  const chicago = `Arabic Comprehensive Lexicon Editorial Council. ${year}. "${titlePart}." Arabic Comprehensive Lexicon (ACL), v1.0, entry ${entry.publicId}, revision ${entry.versionNo}. Accessed ${accessedReadableEn}. ${entryUrl}.`;

  const risLines = [
    'TY  - DICT',
    'AU  - Arabic Comprehensive Lexicon Editorial Council',
    `TI  - ${titlePart}`,
    'T2  - Arabic Comprehensive Lexicon (ACL)',
    `ET  - ACL-ENTRY v1.0, revision ${entry.versionNo}`,
    `PY  - ${year}`,
    `Y2  - ${accessedIso.replace(/-/g, '/')}`,
    `UR  - ${entryUrl}`,
    `AN  - ${entry.publicId}`,
    rootText ? `KW  - Root: ${rootText}` : null,
    `N1  - ${noteParts.join('; ')}`,
    'ER  - ',
  ].filter(Boolean) as string[];

  return {
    citeKey,
    bibtex: bibtexLines.join('\n'),
    apa,
    chicago,
    ris: risLines.join('\n'),
    year,
    accessedIso,
    accessedReadableEn,
    entryUrl,
  };
}

export function getCitationFilename(entry: EntryDetailDTO, format: CitationFormat): string {
  const safeId = entry.publicId.replace(/[^A-Za-z0-9._-]/g, '_');
  const ext = format === 'bibtex' ? 'bib' : format === 'ris' ? 'ris' : 'txt';
  return `${safeId}-${format}.${ext}`;
}
