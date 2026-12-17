import { readContent } from '../../lib/maritimeContent';
import CategoryEditor from './CategoryEditor';

export const dynamic = 'force-dynamic';

export default function MaritimeCategoriesPage() {
  return (
    <CategoryEditor
      initialContent={readContent()}
    />
  );
}
