import prisma from '@/lib/db';
import AdminReportsClient from '@/components/admin/AdminReportsClient';

export default async function AdminReportsPage() {
  const reports = await prisma.correctionReport.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      article: { select: { id: true, title: true, slug: true } },
      user: { select: { name: true, email: true } },
    },
  });

  return <AdminReportsClient initialReports={reports} />;
}
