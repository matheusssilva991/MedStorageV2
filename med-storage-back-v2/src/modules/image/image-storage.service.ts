import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, type ReadStream } from 'node:fs';
import { mkdir, stat, unlink, writeFile } from 'node:fs/promises';
import * as path from 'node:path';

@Injectable()
export class ImageStorageService {
  private readonly logger = new Logger(ImageStorageService.name);
  private readonly uploadDir: string;

  constructor(config: ConfigService) {
    this.uploadDir = path.resolve(
      config.get<string>('UPLOAD_DIR') ?? './uploads',
    );
  }

  async save(buffer: Buffer, extension: string) {
    await mkdir(this.uploadDir, { recursive: true });
    const storedName = `${randomUUID()}.${extension}`;
    const fullPath = this.resolveStoredPath(storedName);
    const sha256 = createHash('sha256').update(buffer).digest('hex');

    await writeFile(fullPath, buffer, { flag: 'wx' });

    return {
      storedName,
      sha256,
      sizeBytes: buffer.length,
    };
  }

  async remove(storedName: string): Promise<void> {
    const fullPath = this.resolveStoredPath(storedName);
    try {
      await unlink(fullPath);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT') {
        this.logger.warn(
          `Não foi possível remover o arquivo ${storedName}: ${String(error)}`,
        );
      }
    }
  }

  async removeMany(storedNames: string[]): Promise<void> {
    await Promise.all(storedNames.map((name) => this.remove(name)));
  }

  async openReadStream(storedName: string): Promise<ReadStream> {
    const fullPath = this.resolveStoredPath(storedName);
    try {
      await stat(fullPath);
    } catch {
      throw new NotFoundException('Arquivo da imagem não encontrado no armazenamento.');
    }
    return createReadStream(fullPath);
  }

  private resolveStoredPath(storedName: string): string {
    const safeName = path.basename(storedName);
    return path.join(this.uploadDir, safeName);
  }
}
