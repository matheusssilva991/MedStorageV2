import { QueryFilter, Types } from 'mongoose';
import { Database } from './schema/database.entity';

export function matchDatabaseReferences(
  field: 'examType' | 'imageType',
  ids: Types.ObjectId[],
): QueryFilter<Database> {
  const legacyId = { $ifNull: [`$${field}`, null] };
  return {
    $or: [
      { [field]: { $in: ids } },
      // Older versions stored the same IDs as strings.
      { $expr: { $in: [legacyId, ids.map((id) => id.toHexString())] } },
    ],
  };
}
