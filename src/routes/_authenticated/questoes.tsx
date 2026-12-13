import { createFileRoute } from '@tanstack/react-router';
import { pedagogyHead } from '@/lib/pedagogy-queries';
import { QuestionsStudy } from '@/components/pedagogy/QuestionsStudy';

export const Route = createFileRoute('/_authenticated/questoes')({
  validateSearch: (search: Record<string, unknown>): { disciplina?: string } =>
    typeof search['disciplina'] === 'string' ? { disciplina: search['disciplina'] } : {},
  head: () =>
    pedagogyHead(
      'Banco de Questões',
      'Questões próprias e autorizadas, respostas e histórico para a preparação PRF 2027+.',
    ),
  component: QuestionsStudy,
});
