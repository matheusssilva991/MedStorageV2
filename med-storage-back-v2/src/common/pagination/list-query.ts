import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export type SortDirection = 'asc' | 'desc';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export class PaginationMetaDto implements PaginationMeta {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  limit: number;

  @ApiProperty({ example: 25 })
  total: number;

  @ApiProperty({ example: 3 })
  totalPages: number;

  @ApiProperty({ example: true })
  hasNext: boolean;

  @ApiProperty({ example: false })
  hasPrevious: boolean;
}

export class ListQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Página deve ser um número inteiro.' })
  @Min(1, { message: 'Página mínima é 1.' })
  @Max(1_000_000)
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 1_000_000,
    default: 1,
    example: 1,
  })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limite deve ser um número inteiro.' })
  @Min(1, { message: 'Limite mínimo é 1.' })
  @Max(100, { message: 'Limite máximo é 100.' })
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    default: 10,
    example: 10,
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

export function parseSort(
  sortInput: string | undefined,
  defaultSort: string,
  allowedFields: readonly string[],
): Array<Record<string, SortDirection>> {
  const allowed = new Set([...allowedFields, 'id']);
  const input = (sortInput?.trim() || defaultSort).trim();
  const orderBy: Array<Record<string, SortDirection>> = [];
  const seen = new Set<string>();

  const pushEntry = (field: string, direction: SortDirection) => {
    if (!allowed.has(field)) {
      throw new BadRequestException('Ordenação inválida.');
    }
    if (!seen.has(field)) {
      seen.add(field);
      orderBy.push({ [field]: direction });
    }
  };

  if (input.startsWith('{')) {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(input);
    } catch {
      throw new BadRequestException('Ordenação inválida.');
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new BadRequestException('Ordenação inválida.');
    }
    for (const [field, rawDir] of Object.entries(parsed)) {
      if (rawDir === 1 || rawDir === 'asc' || rawDir === 'ascending') {
        pushEntry(field, 'asc');
      } else if (rawDir === -1 || rawDir === 'desc' || rawDir === 'descending') {
        pushEntry(field, 'desc');
      } else {
        throw new BadRequestException('Ordenação inválida.');
      }
    }
  } else {
    for (const entry of input.split(/\s+/).filter(Boolean)) {
      const descending = entry.startsWith('-');
      const field = descending ? entry.slice(1) : entry;
      if (!field) throw new BadRequestException('Ordenação inválida.');
      pushEntry(field, descending ? 'desc' : 'asc');
    }
  }

  if (!seen.has('id')) {
    orderBy.push({ id: 'asc' });
  }

  return orderBy;
}

export function getPaginationParams(query: ListQueryDto) {
  const page = query.page ?? 1;
  const limit = query.limit ?? 10;
  const skip = (page - 1) * limit;
  return { page, limit, skip, take: limit };
}

export function buildPaginatedResponse<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
): PaginatedResponse<T> {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrevious: page > 1,
    },
  };
}
