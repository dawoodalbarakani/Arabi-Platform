import React from 'react';
import { getAclJsonSchema } from '@/lib/acl/schema-validator';
import { ApiDocsClient } from '@/components/lexicon/api-docs-client';

export const dynamic = 'force-dynamic';

export default function ApiDocsPage() {
  const schema = getAclJsonSchema();
  return <ApiDocsClient schemaJson={JSON.stringify(schema, null, 2)} />;
}
