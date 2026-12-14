export interface User {
  id: string;
  name: string;
  email: string;
  institution: string;
  country: string;
  city?: string | null;
  lattes?: string | null;
  role: 'admin' | 'user';
  createdAt?: string;
  updatedAt?: string;
}

export interface UserSummary {
  id: string;
  name: string;
  email: string;
}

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

export interface ExamType {
  id: string;
  name: string;
  databaseCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ImageType {
  id: string;
  name: string;
  description: string;
  requiredData: string[];
  optionalData: string[];
  databaseCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface DatabaseSummary {
  id: string;
  name: string;
  description: string;
  imageQuality: number[];
  examTypeId: string;
  imageTypeId: string;
  examType: ExamType | null;
  imageType: ImageType | null;
  imageCount?: number;
  url?: string;
  path?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DatabaseRequest {
  name: string;
  description: string;
  imageQuality: number[];
  examTypeId: string;
  imageTypeId: string;
  url?: string;
  path?: string;
}

export interface MedicalImage {
  id: string;
  databaseId: string;
  uploadedById?: string | null;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  quality?: number | null;
  metadata: Record<string, string | number | boolean>;
  createdAt: string;
  updatedAt: string;
  database?: {
    id: string;
    name: string;
    imageQuality: number[];
    examType?: { id: string; name: string } | null;
    imageType?: {
      id: string;
      name: string;
      requiredData: string[];
      optionalData: string[];
    } | null;
  };
  uploadedBy?: UserSummary | null;
}

export interface Solicitation {
  id: string;
  type: 'newUser' | 'newDatabase';
  status: 'pending' | 'accepted' | 'rejected';
  data: Omit<User, 'id' | 'role'> | DatabaseRequest;
  requesterId?: string | null;
  reviewedById?: string | null;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  requester?: UserSummary | null;
  reviewedBy?: UserSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown> | null;
  ipAddress?: string | null;
  createdAt: string;
  actor?: UserSummary | null;
}

export interface DashboardStats {
  totals: {
    databases: number;
    images: number;
    examTypes: number;
    imageTypes: number;
    users?: number;
    admins?: number;
    researchers?: number;
    pendingSolicitations?: number;
    totalStorageBytes?: number;
  };
  databasesByExamType: Array<{ id: string; name: string; count: number }>;
  databasesByImageType: Array<{ id: string; name: string; count: number }>;
  recentDatabases: DatabaseSummary[];
  mySolicitations: {
    pending: number;
    accepted: number;
    rejected: number;
  };
  recentAuditLogs?: AuditLog[];
}
