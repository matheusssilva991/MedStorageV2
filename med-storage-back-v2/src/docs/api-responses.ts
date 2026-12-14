import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationMetaDto } from '../common/pagination/list-query';
import { AuditAction } from '../common/enums/audit-action.enum';
import { SolicitationStatus } from '../common/enums/solicitation-status.enum';
import { SolicitationType } from '../common/enums/solicitation-type.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { uuidSchema } from './api-endpoint';

class BaseRecordResponse {
  @ApiProperty(uuidSchema)
  id: string;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt: string;
}

export class UserSummaryResponse {
  @ApiProperty(uuidSchema)
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ format: 'email' })
  email: string;
}

export class UserResponse extends BaseRecordResponse {
  @ApiProperty()
  name: string;

  @ApiProperty({ format: 'email' })
  email: string;

  @ApiProperty()
  institution: string;

  @ApiProperty()
  country: string;

  @ApiPropertyOptional({ nullable: true })
  city?: string | null;

  @ApiPropertyOptional({ nullable: true })
  lattes?: string | null;

  @ApiProperty({ enum: UserRole, enumName: 'UserRole' })
  role: UserRole;
}

export class AuthTokensResponse {
  @ApiProperty()
  accessToken: string;

  @ApiProperty({ type: UserResponse })
  user: UserResponse;
}

export class OkResponse {
  @ApiProperty({ example: true })
  ok: boolean;
}

export class HealthResponse {
  @ApiProperty({ example: 'ok' })
  status: string;

  @ApiProperty({ example: 'up' })
  database: string;

  @ApiProperty({ format: 'date-time' })
  timestamp: string;
}

export class ExamTypeResponse extends BaseRecordResponse {
  @ApiProperty()
  name: string;

  @ApiPropertyOptional({ example: 0 })
  databaseCount?: number;
}

export class ImageTypeResponse extends BaseRecordResponse {
  @ApiProperty()
  name: string;

  @ApiProperty()
  description: string;

  @ApiProperty({ type: [String] })
  requiredData: string[];

  @ApiProperty({ type: [String] })
  optionalData: string[];

  @ApiPropertyOptional({ example: 0 })
  databaseCount?: number;
}

export class DatabaseResponse extends BaseRecordResponse {
  @ApiProperty()
  name: string;

  @ApiProperty()
  description: string;

  @ApiProperty({ type: [Number] })
  imageQuality: number[];

  @ApiProperty()
  url: string;

  @ApiProperty()
  path: string;

  @ApiProperty(uuidSchema)
  examTypeId: string;

  @ApiProperty(uuidSchema)
  imageTypeId: string;

  @ApiPropertyOptional({ type: ExamTypeResponse })
  examType?: ExamTypeResponse;

  @ApiPropertyOptional({ type: ImageTypeResponse })
  imageType?: ImageTypeResponse;

  @ApiPropertyOptional({ example: 0 })
  imageCount?: number;
}

export class MedicalImageResponse extends BaseRecordResponse {
  @ApiProperty(uuidSchema)
  databaseId: string;

  @ApiPropertyOptional({ ...uuidSchema, nullable: true })
  uploadedById?: string | null;

  @ApiProperty()
  originalName: string;

  @ApiProperty()
  mimeType: string;

  @ApiProperty()
  sizeBytes: number;

  @ApiProperty()
  sha256: string;

  @ApiPropertyOptional({ nullable: true })
  quality?: number | null;

  @ApiProperty({ type: 'object', additionalProperties: true })
  metadata: Record<string, unknown>;
}

export class SolicitationResponse extends BaseRecordResponse {
  @ApiProperty({ enum: SolicitationType, enumName: 'SolicitationType' })
  type: SolicitationType;

  @ApiProperty({ enum: SolicitationStatus, enumName: 'SolicitationStatus' })
  status: SolicitationStatus;

  @ApiProperty({ type: 'object', additionalProperties: true })
  data: Record<string, unknown>;

  @ApiPropertyOptional({ ...uuidSchema, nullable: true })
  requesterId?: string | null;

  @ApiPropertyOptional({ ...uuidSchema, nullable: true })
  reviewedById?: string | null;

  @ApiPropertyOptional({ nullable: true })
  reviewNote?: string | null;

  @ApiPropertyOptional({ format: 'date-time', nullable: true })
  reviewedAt?: string | null;

  @ApiPropertyOptional({ type: UserSummaryResponse, nullable: true })
  requester?: UserSummaryResponse | null;

  @ApiPropertyOptional({ type: UserSummaryResponse, nullable: true })
  reviewedBy?: UserSummaryResponse | null;
}

export class ApproveSolicitationResponse {
  @ApiProperty({ type: SolicitationResponse })
  solicitation: SolicitationResponse;

  @ApiProperty({ type: 'object', additionalProperties: true })
  created: Record<string, unknown>;
}

export class AuditLogResponse {
  @ApiProperty(uuidSchema)
  id: string;

  @ApiPropertyOptional({ ...uuidSchema, nullable: true })
  actorId?: string | null;

  @ApiPropertyOptional({ nullable: true })
  actorEmail?: string | null;

  @ApiProperty({ enum: AuditAction, enumName: 'AuditAction' })
  action: AuditAction;

  @ApiProperty()
  entityType: string;

  @ApiPropertyOptional({ nullable: true })
  entityId?: string | null;

  @ApiPropertyOptional({ type: 'object', additionalProperties: true, nullable: true })
  details?: Record<string, unknown> | null;

  @ApiPropertyOptional({ nullable: true })
  ipAddress?: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;
}

export class DashboardStatsResponse {
  @ApiProperty({ type: 'object', additionalProperties: true })
  totals: Record<string, number>;

  @ApiProperty({ type: 'array', items: { type: 'object', additionalProperties: true } })
  databasesByExamType: Array<{ id: string; name: string; count: number }>;

  @ApiProperty({ type: 'array', items: { type: 'object', additionalProperties: true } })
  databasesByImageType: Array<{ id: string; name: string; count: number }>;

  @ApiProperty({ type: [DatabaseResponse] })
  recentDatabases: DatabaseResponse[];

  @ApiProperty({ type: 'object', additionalProperties: true })
  mySolicitations: { pending: number; accepted: number; rejected: number };

  @ApiPropertyOptional({ type: [AuditLogResponse] })
  recentAuditLogs?: AuditLogResponse[];
}

export function PaginatedApiResponse<T>(itemClass: new () => T) {
  class PaginatedDto {
    @ApiProperty({ type: [itemClass] })
    data: T[];

    @ApiProperty({ type: PaginationMetaDto })
    meta: PaginationMetaDto;
  }
  Object.defineProperty(PaginatedDto, 'name', {
    value: `Paginated${itemClass.name}`,
  });
  return PaginatedDto;
}
