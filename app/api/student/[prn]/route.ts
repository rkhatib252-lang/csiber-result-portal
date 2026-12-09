import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAuthPayload } from '@/lib/admin-auth';
import { normalizePRN } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ prn: string }> }
) {
  const auth = await getAuthPayload(request);
  if (!auth || !auth.sub) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { prn: rawPrn } = await params;
  const prn = normalizePRN(rawPrn);
  if (auth.role !== 'ADMIN' && (auth.role !== 'STUDENT' || !auth.prn || normalizePRN(auth.prn) !== prn)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const student = await prisma.student.findUnique({
    where: { prn },
    include: {
      results: {
        include: {
          subject: true,
          semester: true,
        },
      },
    },
  });

  if (!student) {
    return NextResponse.json({ error: 'Student not found' }, { status: 404 });
  }

  return NextResponse.json(student, { headers: { 'Cache-Control': 'private, no-store' } });
}