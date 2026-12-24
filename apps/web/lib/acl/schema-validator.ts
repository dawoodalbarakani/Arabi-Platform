import fs from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import type { ValidateFunction } from 'ajv';
import { getWorkspaceRoot } from '@/lib/paths';

let cachedValidator: ValidateFunction | null = null;
let cachedSchema: Record<string, unknown> | null = null;

export function getAclJsonSchema(): Record<string, unknown> {
  if (cachedSchema) return cachedSchema;
  const schemaPath = path.resolve(getWorkspaceRoot(), 'schemas', 'acl-entry.schema.json');
  const raw = fs.readFileSync(schemaPath, 'utf-8');
  cachedSchema = JSON.parse(raw) as Record<string, unknown>;
  return cachedSchema;
}

export function getAclValidator(): ValidateFunction {
  if (cachedValidator) return cachedValidator;
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  cachedValidator = ajv.compile(getAclJsonSchema());
  return cachedValidator;
}

export interface SchemaValidationResult {
  valid: boolean;
  errors: Array<{
    path: string;
    message: string;
    keyword: string;
  }>;
}

export function validateAclEntryJson(payload: unknown): SchemaValidationResult {
  const validate = getAclValidator();
  const ok = validate(payload);
  if (ok) {
    return { valid: true, errors: [] };
  }
  const errors = (validate.errors ?? []).map((err) => ({
    path: err.instancePath || '/',
    message: err.message ?? 'Schema validation error',
    keyword: err.keyword,
  }));
  return { valid: false, errors };
}
