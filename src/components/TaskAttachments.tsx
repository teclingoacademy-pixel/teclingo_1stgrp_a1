/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Download, ExternalLink, File, FileImage, FileSpreadsheet, FileText, FileType } from 'lucide-react';
import { taskDownloadUrl, type Task, type TaskAttachment } from '../services/taskService';

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function attachmentItems(task: Task): TaskAttachment[] {
  if (task.attachments && task.attachments.length > 0) return task.attachments;
  if (task.fileUrl) {
    return [{
      id: 'primary',
      taskId: task.id,
      fileName: task.fileName || 'archivo',
      fileUrl: task.fileUrl,
      fileMimeType: task.fileMimeType || 'application/octet-stream',
      fileSize: 0,
      createdAt: task.createdAt,
    }];
  }
  return [];
}

function AttachmentIcon({ fileName, mimeType }: { fileName: string; mimeType: string }) {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  if (mimeType.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) {
    return <FileImage size={14} className="text-cyan-400 shrink-0" />;
  }
  if (['xls', 'xlsx', 'csv'].includes(ext) || mimeType.includes('spreadsheet') || mimeType.includes('csv')) {
    return <FileSpreadsheet size={14} className="text-[#4ADE80] shrink-0" />;
  }
  if (ext === 'pdf' || mimeType === 'application/pdf') {
    return <FileType size={14} className="text-orange-400 shrink-0" />;
  }
  if (['txt', 'md', 'doc', 'docx', 'rtf', 'json'].includes(ext) || mimeType.startsWith('text/')) {
    return <FileText size={14} className="text-[#DEFF9A] shrink-0" />;
  }
  return <File size={14} className="text-white/40 shrink-0" />;
}

export function TaskAttachmentList({ task }: { task: Task }) {
  const items = attachmentItems(task);
  if (items.length === 0) return null;

  return (
    <div className="space-y-2 pt-4">
      <p className="text-[8px] font-black text-white/30 uppercase tracking-[0.25em]">
        {items.length === 1 ? 'Archivo adjunto' : `Archivos adjuntos (${items.length})`}
      </p>
      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-2 p-2.5 rounded-xl bg-white/[0.04] border border-white/10"
          >
            <AttachmentIcon fileName={item.fileName} mimeType={item.fileMimeType} />
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-white/90 truncate" title={item.fileName}>
                {item.fileName}
              </p>
              {item.fileSize > 0 && (
                <p className="text-[8px] font-bold text-white/30 uppercase">{formatFileSize(item.fileSize)}</p>
              )}
            </div>
            <a
              href={item.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Abrir archivo"
              className="p-1.5 rounded-lg text-white/40 hover:text-[#DEFF9A] hover:bg-white/5 transition-colors"
            >
              <ExternalLink size={13} />
            </a>
            <a
              href={taskDownloadUrl(task.id, item.id === 'primary' ? undefined : item.id)}
              download={item.fileName}
              title="Descargar archivo"
              className="p-1.5 rounded-lg text-[#DEFF9A] hover:bg-[#DEFF9A]/10 transition-colors"
            >
              <Download size={13} />
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

export function formatTaskDeadline(task: Task): string {
  if (task.dueDate) {
    const due = new Date(task.dueDate);
    const now = new Date();
    const diffMs = due.getTime() - now.getTime();
    const label = due.toLocaleString(undefined, {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
    if (diffMs < 0) return `Vencida · ${label}`;
    const hours = Math.floor(diffMs / 3600000);
    if (hours < 24) return `${hours}h ${Math.floor((diffMs % 3600000) / 60000)}m restantes · ${label}`;
    return `${Math.floor(hours / 24)}d ${hours % 24}h · ${label}`;
  }
  return `Asignada: ${new Date(task.createdAt).toLocaleDateString()}`;
}
