import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ListQuery, listOptions, literalSearch } from './list-query';
import { DatabaseFilterDto } from './modules/database/dto/database-filter.dto';

describe('list queries', () => {
  it('uses literal, case-insensitive search', () => {
    const search = literalSearch('MRI [a].');
    assert.ok(search.test('mri [A]. #1'));
    assert.ok(!search.test('MRI a1'));
  });

  it('applies the default page size and stabilizes sort ties', () => {
    assert.deepEqual(listOptions({ page: 3 }, 'name', ['name']), {
      limit: 10,
      skip: 20,
      sort: { name: 1, _id: 1 },
    });
  });

  it('validates sorting against the fields supported by the list', () => {
    assert.deepEqual(
      listOptions({ sort: '{"name":-1}' }, 'name', ['name']).sort,
      { name: -1, _id: 1 },
    );
    assert.throws(
      () => listOptions({ sort: 'role' }, 'name', ['name']),
      /Ordenação inválida/,
    );
  });

  it('rejects invalid page numbers, limits and image quality', async () => {
    const paging = plainToInstance(ListQuery, { page: '1.5', limit: '101' });
    assert.deepEqual(
      (await validate(paging)).map(({ property }) => property),
      ['page', 'limit'],
    );
    const filter = plainToInstance(DatabaseFilterDto, {
      imageQuality: 'not-json',
    });
    assert.ok(
      (await validate(filter)).some(
        ({ property }) => property === 'imageQuality',
      ),
    );
  });
});
