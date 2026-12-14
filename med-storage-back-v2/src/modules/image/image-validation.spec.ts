import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BadRequestException } from '@nestjs/common';
import {
  detectImageFormat,
  sanitizeDownloadFilename,
  validateImageMetadata,
} from './image-validation';

describe('image-validation', () => {
  it('detects PNG, JPEG, WebP, and DICOM magic bytes', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    assert.deepEqual(detectImageFormat(png), {
      mimeType: 'image/png',
      extension: 'png',
    });

    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);
    assert.deepEqual(detectImageFormat(jpg), {
      mimeType: 'image/jpeg',
      extension: 'jpg',
    });

    const webp = Buffer.from('RIFF1234WEBPdata');
    assert.deepEqual(detectImageFormat(webp), {
      mimeType: 'image/webp',
      extension: 'webp',
    });

    const dicom = Buffer.alloc(136);
    dicom.write('DICM', 128, 'ascii');
    assert.deepEqual(detectImageFormat(dicom), {
      mimeType: 'application/dicom',
      extension: 'dcm',
    });
  });

  it('rejects SVG, HTML, and spoofed text payloads', () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    const script = Buffer.from('#!/bin/sh\necho pwn');
    assert.equal(detectImageFormat(svg), null);
    assert.equal(detectImageFormat(script), null);
  });

  it('validates required and optional metadata against imageType schema', () => {
    const schema = {
      requiredData: ['patientAge', 'view'],
      optionalData: ['notes'],
    };

    assert.deepEqual(
      validateImageMetadata({ patientAge: '45', view: 'CC', notes: '  ok  ' }, schema),
      { patientAge: '45', view: 'CC', notes: 'ok' },
    );

    assert.throws(
      () => validateImageMetadata({ patientAge: '45' }, schema),
      BadRequestException,
    );

    assert.throws(
      () =>
        validateImageMetadata(
          { patientAge: '45', view: 'CC', extraField: 'nope' },
          schema,
        ),
      BadRequestException,
    );
  });

  it('sanitizes filenames against path traversal and header injection', () => {
    assert.equal(
      sanitizeDownloadFilename('../../evil\r\n"file.png'),
      '.._.._evilfile.png',
    );
  });
});
