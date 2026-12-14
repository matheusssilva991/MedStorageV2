import { Prisma } from '@prisma/client';

export const PUBLIC_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  institution: true,
  country: true,
  city: true,
  lattes: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export const SESSION_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  institution: true,
  country: true,
  city: true,
  lattes: true,
  tokenVersion: true,
} satisfies Prisma.UserSelect;
