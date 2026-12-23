import { apiUrl } from './apiConfig';

export interface TaskAttachment {
  id: string;
  taskId: string;
  fileName: string;
  fileUrl: string;
  fileMimeType: string;
  fileSize: number;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  fileName: string;
  fileUrl: string;
  fileMimeType: string;
  dueDate: string | null;
  groupId: string;
  teacherEmail: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'GRADED';
  createdAt: string;
  updatedAt: string;
  attachments?: TaskAttachment[];
}

export interface CreateTaskData {
  title: string;
  description?: string | null;
  dueDate?: string | null;
  fileName?: string;
  fileUrl?: string;
  fileMimeType?: string;
  attachments?: Array<{
    fileName: string;
    fileUrl: string;
    fileMimeType: string;
    fileSize?: number;
  }>;
  groupId: string;
  teacherEmail: string;
}

export interface ExamSummary {
  id: string;
  code: string;
  title: string;
  type: string;
  durationMinutes: number;
  totalQuestions: number;
  passingScore: number;
  description?: string | null;
  isPublished: boolean;
}

export async function fetchTasks(
  grupoId?: string,
  teacherEmail?: string,
  studentEmail?: string,
): Promise<{ ok: boolean; tasks?: Task[]; error?: string }> {
  try {
    const params = new URLSearchParams();
    if (grupoId) params.set('grupo_id', grupoId);
    if (teacherEmail) params.set('teacher_email', teacherEmail);
    if (studentEmail) params.set('student_email', studentEmail);
    const resp = await fetch(apiUrl(`/api/tasks?${params}`));
    const res = await resp.json();
    if (resp.ok && res?.ok) {
      return { ok: true, tasks: (res.tasks || []) as Task[] };
    }
    return { ok: false, error: res?.error || 'fetch_failed' };
  } catch (err) {
    console.warn('[TaskService] fetchTasks error:', err);
    return { ok: false, error: 'network_error' };
  }
}

export async function fetchPublishedExams(): Promise<ExamSummary[]> {
  try {
    const resp = await fetch(apiUrl('/api/exams'));
    const res = await resp.json();
    if (resp.ok && res?.success && Array.isArray(res.data)) {
      return res.data as ExamSummary[];
    }
    return [];
  } catch (err) {
    console.warn('[TaskService] fetchPublishedExams error:', err);
    return [];
  }
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function uploadTaskFile(
  file: File,
  teacherEmail: string,
): Promise<{ ok: boolean; fileUrl?: string; fileId?: string; error?: string }> {
  try {
    if (file.size > 20 * 1024 * 1024) {
      return { ok: false, error: 'El archivo supera el límite de 20 MB' };
    }
    const base64 = await fileToBase64(file);
    const resp = await fetch(apiUrl('/api/cloudinary-upload'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileBase64: base64,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        folder: 'tareas',
        email: teacherEmail,
      }),
    });
    const res = await resp.json();
    if (resp.ok && res?.ok && res?.fileUrl) {
      return { ok: true, fileUrl: res.fileUrl, fileId: res.fileId };
    }
    return { ok: false, error: res?.error || res?.details || 'upload_failed' };
  } catch (err) {
    console.warn('[TaskService] uploadTaskFile error:', err);
    return { ok: false, error: 'network_error' };
  }
}

export function taskDownloadUrl(taskId: string, attachmentId?: string): string {
  const base = apiUrl(`/api/tasks/${encodeURIComponent(taskId)}/download`);
  return attachmentId ? `${base}?attachmentId=${encodeURIComponent(attachmentId)}` : base;
}

export async function createTask(data: CreateTaskData): Promise<{ ok: boolean; task?: Task; error?: string }> {
  try {
    const resp = await fetch(apiUrl('/api/tasks'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const res = await resp.json();
    if (resp.ok && res?.ok) {
      return { ok: true, task: res.task as Task };
    }
    return { ok: false, error: res?.error || 'create_failed' };
  } catch (err) {
    console.warn('[TaskService] createTask error:', err);
    return { ok: false, error: 'network_error' };
  }
}

export async function updateTask(id: string, data: Partial<CreateTaskData>): Promise<{ ok: boolean; task?: Task; error?: string }> {
  try {
    const resp = await fetch(apiUrl(`/api/tasks/${encodeURIComponent(id)}`), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const res = await resp.json();
    if (resp.ok && res?.ok) {
      return { ok: true, task: res.task as Task };
    }
    return { ok: false, error: res?.error || 'update_failed' };
  } catch (err) {
    console.warn('[TaskService] updateTask error:', err);
    return { ok: false, error: 'network_error' };
  }
}

export async function deleteTask(id: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const resp = await fetch(apiUrl(`/api/tasks/${encodeURIComponent(id)}`), {
      method: 'DELETE',
    });
    const res = await resp.json();
    if (resp.ok && res?.ok) {
      return { ok: true };
    }
    return { ok: false, error: res?.error || 'delete_failed' };
  } catch (err) {
    console.warn('[TaskService] deleteTask error:', err);
    return { ok: false, error: 'network_error' };
  }
}

export async function updateTaskStatus(id: string, status: Task['status']): Promise<{ ok: boolean; task?: Task; error?: string }> {
  try {
    const resp = await fetch(apiUrl(`/api/tasks/${encodeURIComponent(id)}/status`), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const res = await resp.json();
    if (resp.ok && res?.ok) {
      return { ok: true, task: res.task as Task };
    }
    return { ok: false, error: res?.error || 'status_update_failed' };
  } catch (err) {
    console.warn('[TaskService] updateTaskStatus error:', err);
    return { ok: false, error: 'network_error' };
  }
}
