import { BadRequestException } from '@nestjs/common';

export interface DetectedImageFormat {
  mimeType: string;
  extension: string;
}

export function detectImageFormat(buffer: Buffer): DetectedImageFormat | null {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mimeType: 'image/png', extension: 'png' };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: 'image/jpeg', extension: 'jpg' };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mimeType: 'image/webp', extension: 'webp' };
  }

  // BMP: 42 4D
  if (buffer[0] === 0x42 && buffer[1] === 0x4d) {
    return { mimeType: 'image/bmp', extension: 'bmp' };
  }

  // TIFF: II*\0 or MM\0*
  if (
    (buffer[0] === 0x49 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x2a &&
      buffer[3] === 0x00) ||
    (buffer[0] === 0x4d &&
      buffer[1] === 0x4d &&
      buffer[2] === 0x00 &&
      buffer[3] === 0x2a)
  ) {
    return { mimeType: 'image/tiff', extension: 'tiff' };
  }

  // DICOM: "DICM" at byte offset 128
  if (
    buffer.length >= 132 &&
    buffer.subarray(128, 132).toString('ascii') === 'DICM'
  ) {
    return { mimeType: 'application/dicom', extension: 'dcm' };
  }

  return null;
}

export function validateImageMetadata(
  rawMetadata: unknown,
  schema: { requiredData: string[]; optionalData: string[] },
): Record<string, string | number | boolean> {
  if (
    !rawMetadata ||
    typeof rawMetadata !== 'object' ||
    Array.isArray(rawMetadata)
  ) {
    throw new BadRequestException(
      'Metadados da imagem devem ser um objeto JSON.',
    );
  }

  const input = rawMetadata as Record<string, unknown>;
  const allowedKeys = new Set([...schema.requiredData, ...schema.optionalData]);

  for (const key of Object.keys(input)) {
    if (!allowedKeys.has(key)) {
      throw new BadRequestException(
        `Campo de metadado não permitido para este tipo de imagem: ${key}.`,
      );
    }
  }

  const normalized: Record<string, string | number | boolean> = {};

  for (const key of allowedKeys) {
    if (!(key in input) || input[key] === undefined || input[key] === null) {
      continue;
    }
    const val = input[key];
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed.length > 500) {
        throw new BadRequestException(
          `Valor do campo "${key}" excede 500 caracteres.`,
        );
      }
      if (trimmed !== '') {
        normalized[key] = trimmed;
      }
    } else if (typeof val === 'number' && Number.isFinite(val)) {
      normalized[key] = val;
    } else if (typeof val === 'boolean') {
      normalized[key] = val;
    } else {
      throw new BadRequestException(
        `Valor inválido para o campo de metadado "${key}".`,
      );
    }
  }

  for (const requiredKey of schema.requiredData) {
    if (!(requiredKey in normalized)) {
      throw new BadRequestException(
        `Campo obrigatório ausente nos metadados: ${requiredKey}.`,
      );
    }
  }

  return normalized;
}

export function sanitizeDownloadFilename(name: string): string {
  const base = name.replace(/[/\\]/g, '_').replace(/[\r\n\t\0"]/g, '');
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 150);
  return cleaned || 'imagem';
}
