import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { ProjectEditor } from '@/components/features/project-editor';
import { ApiError, apiGet, requireSession } from '@/lib/server-api';
import type { Project } from '@/lib/types';

export const metadata: Metadata = { title: 'Edit project' };
const dhakaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Dhaka' });

export default async function EditProject({ params }: PageProps<'/projects/[id]/edit'>) {
  const [{ account }, { id }] = await Promise.all([requireSession(), params]);
  if (!z.uuid().safeParse(id).success) notFound();

  let project: Project;
  try {
    project = await apiGet<Project>('/projects/' + id);
  } catch (error) {
    if (error instanceof ApiError && [403, 404].includes(error.status)) notFound();
    throw error;
  }
  if (project.ownerId !== account.id || project.status !== 'OPEN') notFound();
  const { title, description, stage, compensationKind, expiresAt } = project;

  return (
    <section className="member-panel space-y-5">
      <Link className="site-link" href={'/projects/' + id}>
        Back to project
      </Link>
      <h1>Edit project</h1>
      <ProjectEditor
        project={{
          id,
          title,
          description,
          stage,
          compensationKind,
          closingDate: expiresAt ? dhakaDate.format(new Date(expiresAt)) : '',
        }}
      />
    </section>
  );
}
