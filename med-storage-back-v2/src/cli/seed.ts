import { createHash, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import { deflateSync } from 'node:zlib';
import {
  AuditAction,
  PrismaClient,
  SolicitationStatus,
  SolicitationType,
  UserRole,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { BCRYPT_ROUNDS } from '../common/validation/validation.helpers';

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc & 1) !== 0 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBuffer = Buffer.from(type, 'ascii');
  const lengthBuffer = Buffer.alloc(4);
  lengthBuffer.writeUInt32BE(data.length, 0);

  const crcInput = Buffer.concat([typeBuffer, data]);
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crc32(crcInput), 0);

  return Buffer.concat([lengthBuffer, typeBuffer, data, crcBuffer]);
}

function createSampleGrayscalePng(variant: number): Buffer {
  const width = 128;
  const height = 128;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 0; // grayscale
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width + 1;
  const raw = Buffer.alloc(stride * height);
  const cx = 64 + (variant - 1) * 8;
  const cy = 64;

  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * stride;
    raw[rowOffset] = 0; // filter type None
    for (let x = 0; x < width; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const base = Math.max(15, Math.min(240, Math.round(210 - dist * 2.4)));
      const grid = (x + y + variant * 11) % 16 === 0 ? 12 : 0;
      raw[rowOffset + 1 + x] = Math.min(255, base + grid);
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat = deflateSync(raw);

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

async function seed() {
  const prisma = new PrismaClient();
  const uploadDir = path.resolve(process.env.UPLOAD_DIR ?? './uploads');
  await mkdir(uploadDir, { recursive: true });

  try {
    const adminPasswordHash = await bcrypt.hash('Admin@123456', BCRYPT_ROUNDS);
    const researcherPasswordHash = await bcrypt.hash(
      'Pesquisador@123',
      BCRYPT_ROUNDS,
    );

    const admin = await prisma.user.upsert({
      where: { email: 'admin@medstorage.local' },
      update: {},
      create: {
        name: 'Administrador MedStorage',
        email: 'admin@medstorage.local',
        passwordHash: adminPasswordHash,
        institution: 'Hospital Universitário',
        country: 'Brasil',
        city: 'São Paulo',
        role: UserRole.admin,
      },
    });

    const researcher = await prisma.user.upsert({
      where: { email: 'pesquisador@medstorage.local' },
      update: {},
      create: {
        name: 'Dra. Maria Pesquisadora',
        email: 'pesquisador@medstorage.local',
        passwordHash: researcherPasswordHash,
        institution: 'Instituto de Pesquisa Médica',
        country: 'Brasil',
        city: 'Campinas',
        lattes: 'https://lattes.cnpq.br/1234567890123456',
        role: UserRole.user,
      },
    });

    const examTypeNames = [
      'Mamografia',
      'Tomografia Computadorizada',
      'Ressonância Magnética',
      'Radiografia de Tórax',
    ];
    const examTypes = new Map<string, string>();
    for (const name of examTypeNames) {
      const record = await prisma.examType.upsert({
        where: { name },
        update: {},
        create: { name },
      });
      examTypes.set(name, record.id);
    }

    const imageTypeDefs = [
      {
        name: 'DICOM Mamografia',
        description:
          'Imagens mamográficas digitais com incidência, lateralidade e classificação BI-RADS.',
        requiredData: ['view', 'laterality', 'birads'],
        optionalData: ['patientAge', 'density', 'notes'],
      },
      {
        name: 'DICOM Tomografia',
        description:
          'Cortes tomográficos axiais com espessura de corte e região anatômica.',
        requiredData: ['sliceThickness', 'bodyPart'],
        optionalData: ['contrast', 'notes'],
      },
      {
        name: 'PNG Radiografia',
        description:
          'Radiografias convertidas em PNG de alta resolução com projeção e achado principal.',
        requiredData: ['projection', 'diagnosis'],
        optionalData: ['patientAge', 'notes'],
      },
    ];
    const imageTypes = new Map<string, string>();
    for (const def of imageTypeDefs) {
      const record = await prisma.imageType.upsert({
        where: { name: def.name },
        update: {},
        create: def,
      });
      imageTypes.set(def.name, record.id);
    }

    const databaseDefs = [
      {
        name: 'CBIS-DDSM Demo',
        description:
          'Subconjunto de mamografias digitais curadas para detecção de massas e microcalcificações.',
        examTypeId: examTypes.get('Mamografia')!,
        imageTypeId: imageTypes.get('DICOM Mamografia')!,
        imageQuality: [8, 12, 16],
        url: 'https://wiki.cancerimagingarchive.net/display/Public/CBIS-DDSM',
        sampleFile: 'cbis_ddsm_01.png',
        sampleQuality: 12,
        sampleMetadata: {
          view: 'CC',
          laterality: 'L',
          birads: '4',
          patientAge: '54',
          density: 'C',
        },
      },
      {
        name: 'LIDC-IDRI Demo',
        description:
          'Coleção de tomografias torácicas para rastreamento e segmentação de nódulos pulmonares.',
        examTypeId: examTypes.get('Tomografia Computadorizada')!,
        imageTypeId: imageTypes.get('DICOM Tomografia')!,
        imageQuality: [12, 16],
        url: 'https://wiki.cancerimagingarchive.net/display/Public/LIDC-IDRI',
        sampleFile: 'lidc_idri_01.png',
        sampleQuality: 16,
        sampleMetadata: {
          sliceThickness: '1.25mm',
          bodyPart: 'CHEST',
          contrast: 'Sem contraste',
        },
      },
      {
        name: 'ChestX-Ray Demo',
        description:
          'Radiografias torácicas frontais anotadas para triagem de achados pulmonares.',
        examTypeId: examTypes.get('Radiografia de Tórax')!,
        imageTypeId: imageTypes.get('PNG Radiografia')!,
        imageQuality: [8, 12],
        url: 'https://nihcc.app.box.com/v/ChestXray-NIHCC',
        sampleFile: 'chest_xray_01.png',
        sampleQuality: 8,
        sampleMetadata: {
          projection: 'PA',
          diagnosis: 'Normal',
          patientAge: '41',
        },
      },
    ];

    for (let index = 0; index < databaseDefs.length; index += 1) {
      const def = databaseDefs[index];
      const db = await prisma.database.upsert({
        where: { name: def.name },
        update: {},
        create: {
          name: def.name,
          description: def.description,
          examTypeId: def.examTypeId,
          imageTypeId: def.imageTypeId,
          imageQuality: def.imageQuality,
          url: def.url,
        },
      });

      const existingImages = await prisma.medicalImage.count({
        where: { databaseId: db.id },
      });

      if (existingImages === 0) {
        const pngBuffer = createSampleGrayscalePng(index);
        const storedName = `${randomUUID()}.png`;
        const fullPath = path.join(uploadDir, storedName);
        const sha256 = createHash('sha256').update(pngBuffer).digest('hex');

        await writeFile(fullPath, pngBuffer, { flag: 'wx' });

        try {
          await prisma.medicalImage.create({
            data: {
              databaseId: db.id,
              uploadedById: admin.id,
              originalName: def.sampleFile,
              storedName,
              mimeType: 'image/png',
              sizeBytes: pngBuffer.length,
              sha256,
              quality: def.sampleQuality,
              metadata: def.sampleMetadata,
            },
          });
        } catch (err) {
          await writeFile(fullPath, Buffer.alloc(0)).catch(() => {});
          throw err;
        }
      }
    }

    const pendingUserEmail = 'novo.pesquisador@medstorage.local';
    const existingPendingUser = await prisma.solicitation.findFirst({
      where: {
        type: SolicitationType.newUser,
        data: { path: ['email'], equals: pendingUserEmail },
      },
    });
    if (!existingPendingUser) {
      await prisma.solicitation.create({
        data: {
          type: SolicitationType.newUser,
          status: SolicitationStatus.pending,
          passwordHash: researcherPasswordHash,
          data: {
            name: 'Dr. Carlos Solicitante',
            email: pendingUserEmail,
            institution: 'Universidade Federal',
            country: 'Brasil',
            city: 'Belo Horizonte',
            lattes: 'https://lattes.cnpq.br/9876543210987654',
          },
        },
      });
    }

    const pendingDbName = 'MIAS Mammography Demo';
    const existingPendingDb = await prisma.solicitation.findFirst({
      where: {
        type: SolicitationType.newDatabase,
        data: { path: ['name'], equals: pendingDbName },
      },
    });
    if (!existingPendingDb) {
      await prisma.solicitation.create({
        data: {
          type: SolicitationType.newDatabase,
          status: SolicitationStatus.pending,
          requesterId: researcher.id,
          data: {
            name: pendingDbName,
            description:
              'Base clássica de mamografias digitalizadas para validação de algoritmos.',
            examTypeId: examTypes.get('Mamografia')!,
            imageTypeId: imageTypes.get('DICOM Mamografia')!,
            imageQuality: [8],
            url: 'https://www.repository.cam.ac.uk/handle/1810/250394',
            path: '',
          },
        },
      });
    }

    const rejectedDbName = 'Banco Incompleto Demo';
    const existingRejectedDb = await prisma.solicitation.findFirst({
      where: {
        type: SolicitationType.newDatabase,
        data: { path: ['name'], equals: rejectedDbName },
      },
    });
    if (!existingRejectedDb) {
      await prisma.solicitation.create({
        data: {
          type: SolicitationType.newDatabase,
          status: SolicitationStatus.rejected,
          requesterId: researcher.id,
          reviewedById: admin.id,
          reviewedAt: new Date(),
          reviewNote:
            'Descrição insuficiente: informe a resolução das imagens e a fonte oficial do conjunto.',
          data: {
            name: rejectedDbName,
            description: 'Banco de teste sem metadados completos.',
            examTypeId: examTypes.get('Ressonância Magnética')!,
            imageTypeId: imageTypes.get('DICOM Tomografia')!,
            imageQuality: [8],
            url: '',
            path: '',
          },
        },
      });
    }

    const auditCount = await prisma.auditLog.count();
    if (auditCount === 0) {
      await prisma.auditLog.create({
        data: {
          actorId: admin.id,
          actorEmail: admin.email,
          action: AuditAction.DATABASE_CREATED,
          entityType: 'seed',
          details: {
            message: 'Dados iniciais populados via npm run seed.',
          },
        },
      });
    }

    process.stdout.write(
      [
        'Seed concluído com sucesso!',
        'Credenciais de acesso criadas/mantidas:',
        '  Admin:       admin@medstorage.local / Admin@123456',
        '  Pesquisador: pesquisador@medstorage.local / Pesquisador@123',
        '',
      ].join('\n'),
    );
  } finally {
    await prisma.$disconnect();
  }
}

void seed().catch((error: unknown) => {
  process.stderr.write(
    `Falha ao executar seed: ${
      error instanceof Error ? error.message : String(error)
    }\n`,
  );
  process.exitCode = 1;
});
