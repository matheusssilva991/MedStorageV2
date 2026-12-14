import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BadRequestException } from '@nestjs/common';
import {
  buildPaginatedResponse,
  getPaginationParams,
  parseSort,
} from './list-query';

describe('list-query helpers', () => {
  it('parses whitespace and JSON sort inputs against allowed fields', () => {
    assert.deepEqual(parseSort('-createdAt name', 'name', ['name', 'createdAt']), [
      { createdAt: 'desc' },
      { name: 'asc' },
      { id: 'asc' },
    ]);

    assert.deepEqual(parseSort('{"name":-1}', 'name', ['name']), [
      { name: 'desc' },
      { id: 'asc' },
    ]);
  });

  it('rejects disallowed sort fields or invalid directions', () => {
    assert.throws(
      () => parseSort('passwordHash', 'name', ['name']),
      BadRequestException,
    );
    assert.throws(
      () => parseSort('{"name":"sideways"}', 'name', ['name']),
      BadRequestException,
    );
    assert.throws(
      () => parseSort('{invalid', 'name', ['name']),
      BadRequestException,
    );
  });

  it('computes pagination params and metadata accurately', () => {
    assert.deepEqual(getPaginationParams({ page: 2, limit: 10 }), {
      page: 2,
      limit: 10,
      skip: 10,
      take: 10,
    });

    const response = buildPaginatedResponse(['a', 'b'], 25, 2, 10);
    assert.deepEqual(response, {
      data: ['a', 'b'],
      meta: {
        page: 2,
        limit: 10,
        total: 25,
        totalPages: 3,
        hasNext: true,
        hasPrevious: true,
      },
    });
  });
});
