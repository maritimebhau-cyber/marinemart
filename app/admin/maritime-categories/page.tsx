import { readContent } from '../../lib/maritimeContent';
import { usesBlobStorage } from '../../lib/privateBlob';
import CategoryEditor from './CategoryEditor';

export const dynamic = 'force-dynamic';

export default async function MaritimeCategoriesPage() {
  return (
    <CategoryEditor
      initialContent={await readContent()}
      useBlob={usesBlobStorage()}
    />
  );
}
