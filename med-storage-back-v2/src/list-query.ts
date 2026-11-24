import { ApiPropertyOptional } from '@nestjs/swagger';
import { BadRequestException } from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { SortOrder } from 'mongoose';

export class ListQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 1_000_000,
    example: 1,
  })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    description: 'O padrão é 10 quando há página.',
  })
  limit?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({
    maxLength: 200,
    description:
      'Ordenação por campos permitidos pela operação. Use -campo para ordem decrescente.',
    example: '-createdAt',
  })
  sort?: string;
}

export function literalSearch(value: string): RegExp {
  return new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}

export function listOptions(
  query: ListQuery,
  defaultSort: string,
  fields: string[],
) {
  const sort: Record<string, SortOrder> = {};
  const allowed = new Set([...fields, '_id']);
  const input = (query.sort || defaultSort).trim();

  function add(field: string, direction: unknown) {
    if (
      !allowed.has(field) ||
      ![1, -1, 'asc', 'ascending', 'desc', 'descending'].includes(
        direction as SortOrder,
      )
    ) {
      throw new BadRequestException('Ordenação inválida.');
    }
    sort[field] = direction as SortOrder;
  }

  if (input.startsWith('{')) {
    let parsed: Record<string, SortOrder>;
    try {
      parsed = JSON.parse(input);
    } catch {
      throw new BadRequestException('Ordenação inválida.');
    }
    for (const [field, direction] of Object.entries(parsed))
      add(field, direction);
  } else {
    for (const entry of input.split(/\s+/)) {
      const descending = entry.startsWith('-');
      add(descending ? entry.slice(1) : entry, descending ? -1 : 1);
    }
  }
  sort._id ??= 1;

  const limit = query.limit ?? (query.page !== undefined ? 10 : undefined);
  const skip = limit ? ((query.page ?? 1) - 1) * limit : 0;
  return { sort, limit, skip };
}
