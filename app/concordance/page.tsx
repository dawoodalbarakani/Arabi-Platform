import type { Metadata } from 'next';
import { ConcordanceClient } from '@/components/corpus/concordance-client';

export const metadata: Metadata = {
  title: 'محرك الشواهد وسياقات الاستخدام التراثية | المعجم العربي الشامل',
  description:
    'محرك بحث الشواهد وسياقات الاستخدام الحية من أمهات المعاجم العربية الكلاسيكية (العين، مقاييس اللغة، الصحاح، أساس البلاغة، لسان العرب، وتاج العروس).',
};

export default function ConcordancePage() {
  return <ConcordanceClient />;
}
