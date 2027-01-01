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

export interface TaskCompletion {
  id: string;
  taskId: string;
  studentEmail: string;
  deliveredAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  fileName: string;
  fileUrl: string;
  fileMimeType: string;
  dueDate: string | null;
  value: number;
  deliveryPercentage: number;
  explanation: string | null;
  activityType: string | null;
  weekNumber: number | null;
  semesterCode: string | null;
  moduleCode: string | null;
  aiGenerated: boolean;
  aiPrompt: string | null;
  aiResponse: string | null;
  groupId: string;
  teacherEmail: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'GRADED';
  createdAt: string;
  updatedAt: string;
  attachments?: TaskAttachment[];
  completions?: TaskCompletion[];
}

export interface CreateTaskData {
  title: string;
  description?: string | null;
  dueDate?: string | null;
  value?: number;
  deliveryPercentage?: number;
  explanation?: string | null;
  activityType?: string | null;
  weekNumber?: number | null;
  semesterCode?: string | null;
  moduleCode?: string | null;
  aiGenerated?: boolean;
  aiPrompt?: string | null;
  aiResponse?: string | null;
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

export interface TaskProposal {
  type: string;
  title: string;
  description: string;
  explanation: string;
  dueDate: string;
  value: number;
  deliveryPercentage: number;
}

export interface PlanningWeek {
  weekNumber: number;
  phase: string | null;
  fechas: string;
  ejeTematico: string;
  unidadLibro: string;
  paginas: string;
  kpi: string;
  horasJson: unknown;
}

export interface PlanningResponse {
  ok: boolean;
  currentDate: string;
  suggestedWeek: number;
  semesterCode: string;
  moduleCode: string;
  weeks: PlanningWeek[];
  selectedWeek: PlanningWeek | null;
  mallaWeek: { title?: string; grammarFocus?: string; mcer?: string } | null;
}

export interface GenerateTasksResponse {
  ok: boolean;
  weekNumber: number;
  suggestedWeek: number;
  currentDate: string;
  semesterCode: string;
  moduleCode: string;
  weekTheme: string;
  activities: TaskProposal[];
  aiGenerated: boolean;
  aiModel?: string;
  aiPrompt: string;
  aiResponse: string;
  warning?: string;
}

export interface ExamSummary {
  id: string;
  code: string;
  title: string;
  type: string;
  durationMinutes: number;
  totalQuestions: number;
  questionCount?: number;
  passingScore: number;
  passingPercentage?: number;
  description?: string | null;
  isPublished: boolean;
  isCustom?: boolean;
  targetGroupId?: string | null;
  targetGroupLabel?: string | null;
  semesterLabel?: string | null;
  weekNumber?: number | null;
  weekNumbers?: number[];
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

export async function fetchPublishedExams(opts?: { email?: string; grupoId?: string }): Promise<ExamSummary[]> {
  try {
    const params = new URLSearchParams();
    if (opts?.email) params.set('email', opts.email);
    if (opts?.grupoId) params.set('grupoId', opts.grupoId);
    const qs = params.toString();
    const resp = await fetch(apiUrl(`/api/exams${qs ? `?${qs}` : ''}`));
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

export async function fetchTaskPlanning(weekNumber?: number): Promise<PlanningResponse | null> {
  try {
    const resp = await fetch(apiUrl(`/api/tasks/planning${weekNumber ? `?weekNumber=${weekNumber}` : ''}`));
    const res = await resp.json();
    return resp.ok && res?.ok ? (res as PlanningResponse) : null;
  } catch (err) {
    console.warn('[TaskService] fetchTaskPlanning error:', err);
    return null;
  }
}

export async function generateTaskProposals(
  weekNumber?: number,
  notes?: string,
): Promise<GenerateTasksResponse | null> {
  try {
    const resp = await fetch(apiUrl('/api/tasks/generate'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ weekNumber, notes }),
    });
    const res = await resp.json();
    return resp.ok && res?.ok ? (res as GenerateTasksResponse) : null;
  } catch (err) {
    console.warn('[TaskService] generateTaskProposals error:', err);
    return null;
  }
}

export async function acceptTaskProposal(payload: {
  groupId: string;
  teacherEmail: string;
  activity: TaskProposal;
  weekNumber?: number;
  semesterCode?: string;
  moduleCode?: string;
  aiGenerated?: boolean;
  aiPrompt?: string;
  aiResponse?: string;
  attachments?: CreateTaskData['attachments'];
}): Promise<{ ok: boolean; task?: Task; error?: string }> {
  try {
    const resp = await fetch(apiUrl('/api/tasks/accept'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const res = await resp.json();
    if (resp.ok && res?.ok) return { ok: true, task: res.task as Task };
    return { ok: false, error: res?.error || 'accept_failed' };
  } catch (err) {
    console.warn('[TaskService] acceptTaskProposal error:', err);
    return { ok: false, error: 'network_error' };
  }
}

export async function deliverTask(
  taskId: string,
  studentEmail: string,
): Promise<{ ok: boolean; task?: Task; error?: string }> {
  try {
    const resp = await fetch(apiUrl(`/api/tasks/${encodeURIComponent(taskId)}/deliver`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentEmail }),
    });
    const res = await resp.json();
    if (resp.ok && res?.ok) return { ok: true, task: res.task as Task };
    return { ok: false, error: res?.error || 'deliver_failed' };
  } catch (err) {
    console.warn('[TaskService] deliverTask error:', err);
    return { ok: false, error: 'network_error' };
  }
}

export async function undoTaskDelivery(
  taskId: string,
  studentEmail: string,
): Promise<{ ok: boolean; task?: Task; error?: string }> {
  try {
    const resp = await fetch(apiUrl(`/api/tasks/${encodeURIComponent(taskId)}/deliver`), {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentEmail }),
    });
    const res = await resp.json();
    if (resp.ok && res?.ok) return { ok: true, task: res.task as Task };
    return { ok: false, error: res?.error || 'undo_delivery_failed' };
  } catch (err) {
    console.warn('[TaskService] undoTaskDelivery error:', err);
    return { ok: false, error: 'network_error' };
  }
}

export async function fetchAuditTasks(groupId?: string): Promise<Task[]> {
  try {
    const resp = await fetch(apiUrl(`/api/tasks/audit${groupId ? `?groupId=${encodeURIComponent(groupId)}` : ''}`));
    const res = await resp.json();
    return resp.ok && res?.ok && Array.isArray(res.tasks) ? (res.tasks as Task[]) : [];
  } catch (err) {
    console.warn('[TaskService] fetchAuditTasks error:', err);
    return [];
  }
}
