'use client';

import React, { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { toast } from 'sonner';
import { Upload, X, Download, Loader, FileText, Image, File } from 'lucide-react';

interface Attachment {
  id: number;
  tour_task_id: number;
  uploaded_by_id: number;
  original_name: string;
  file_path: string;
  file_type: string;
  file_size: number;
  file_extension: string;
  attachment_type: 'document' | 'image' | 'file';
  created_at: string;
  uploadedBy?: {
    id: number;
    name: string;
    photo_path?: string;
  };
}

interface TaskAttachmentsProps {
  tourId: number;
  taskId: number;
  canUpload?: boolean;
  onAttachmentAdded?: (attachment: Attachment) => void;
  onAttachmentRemoved?: (attachmentId: number) => void;
}

export default function TaskAttachments({
  tourId,
  taskId,
  canUpload = true,
  onAttachmentAdded,
  onAttachmentRemoved,
}: TaskAttachmentsProps) {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    fetchAttachments();
  }, [tourId, taskId]);

  const fetchAttachments = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(
        `/tours/${tourId}/tasks/${taskId}/attachments`
      );
      setAttachments(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to fetch attachments', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    for (const file of files) {
      if (file.size > 100 * 1024 * 1024) {
        toast.error(`File ${file.name} is too large (max 100MB)`);
        continue;
      }

      setUploading(true);
      setUploadProgress(0);

      try {
        const formData = new FormData();
        formData.append('file', file);

        const res = await apiClient.post(
          `/tours/${tourId}/tasks/${taskId}/attachments`,
          formData
        );

        const newAttachment = res.data?.data;
        setAttachments((prev) => [newAttachment, ...prev]);
        onAttachmentAdded?.(newAttachment);
        toast.success(`${file.name} uploaded successfully`);
      } catch (err: any) {
        console.error('Failed to upload file', err);
        toast.error(`Failed to upload ${file.name}`);
      } finally {
        setUploading(false);
        setUploadProgress(0);
      }
    }

    // Reset input
    e.target.value = '';
  };

  const handleDelete = async (attachmentId: number, fileName: string) => {
    if (!confirm(`Delete "${fileName}"?`)) return;

    try {
      await apiClient.delete(
        `/tours/${tourId}/tasks/${taskId}/attachments/${attachmentId}`
      );

      setAttachments((prev) =>
        prev.filter((att) => att.id !== attachmentId)
      );
      onAttachmentRemoved?.(attachmentId);
      toast.success('Attachment deleted');
    } catch (err: any) {
      console.error('Failed to delete attachment', err);
      toast.error('Failed to delete attachment');
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const assetBaseUrl =
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '') ||
    'http://localhost:8000';

  const getFileIcon = (attachmentType: string) => {
    switch (attachmentType) {
      case 'image':
        return <Image className="w-5 h-5 text-blue-500" />;
      case 'document':
        return <FileText className="w-5 h-5 text-red-500" />;
      default:
        return <File className="w-5 h-5 text-slate-500" />;
    }
  };

  const buildAttachmentUrl = (filePath: string) => {
    if (!filePath) return '';
    const normalizedPath = filePath.startsWith('/') ? filePath : `/storage/${filePath}`;
    if (normalizedPath.startsWith('/storage/')) {
      return `${assetBaseUrl}${normalizedPath}`;
    }
    return normalizedPath;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  return (
    <div className="space-y-4">
      {/* Upload Section */}
      {canUpload && (
        <div className="rounded-lg border-2 border-dashed border-slate-300 p-6 hover:border-cyan-600 hover:bg-cyan-50 transition">
          <input
            type="file"
            multiple
            onChange={handleFileUpload}
            disabled={uploading}
            className="hidden"
            id="attachment-input"
            accept="*"
          />
          <label htmlFor="attachment-input" className="cursor-pointer block">
            <div className="flex flex-col items-center justify-center">
              <Upload className="w-8 h-8 text-slate-400 mb-2" />
              <p className="text-sm font-medium text-slate-700">
                Click to upload or drag and drop
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Images, documents, files (Max 100MB each)
              </p>
            </div>
          </label>

          {uploading && (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">Uploading...</span>
                <span className="font-mono text-slate-600">{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200">
                <div
                  className="h-2 rounded-full bg-cyan-600 transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Attachments List */}
      <div>
        <h3 className="font-medium text-slate-900 mb-3">
          Attachments ({attachments.length})
        </h3>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader className="w-6 h-6 text-slate-400 animate-spin" />
          </div>
        ) : attachments.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-8 text-center">
            <File className="w-8 h-8 mx-auto text-slate-400 mb-2" />
            <p className="text-sm text-slate-600">
              No attachments yet. Upload one to get started!
            </p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="rounded-lg border border-slate-200 bg-white p-4 hover:shadow-md transition group"
              >
                {/* Preview for Images */}
                {attachment.attachment_type === 'image' && (
                  <div className="mb-3 rounded-lg overflow-hidden bg-slate-100 h-40 flex items-center justify-center">
                    <img
                      src={buildAttachmentUrl(attachment.file_path)}
                      alt={attachment.original_name}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                )}

                {/* File Info */}
                <div className="space-y-2">
                  <div className="flex items-start gap-2">
                    {getFileIcon(attachment.attachment_type)}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {attachment.original_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatFileSize(attachment.file_size)}
                      </p>
                    </div>
                  </div>

                  {/* Meta Info */}
                  <div className="text-xs text-slate-500 space-y-1">
                    <p>
                      By{' '}
                      <span className="font-medium text-slate-700">
                        {attachment.uploadedBy?.name || 'Unknown'}
                      </span>
                    </p>
                    <p>{formatDate(attachment.created_at)}</p>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-2 border-t border-slate-100">
                    <a
                      href={buildAttachmentUrl(attachment.file_path)}
                      download={attachment.original_name}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 flex items-center justify-center gap-1 rounded-md bg-cyan-50 hover:bg-cyan-100 text-cyan-700 px-3 py-2 text-xs font-medium transition"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </a>

                    {canUpload && (
                      <button
                        onClick={() =>
                          handleDelete(attachment.id, attachment.original_name)
                        }
                        className="flex items-center justify-center rounded-md bg-red-50 hover:bg-red-100 text-red-700 px-3 py-2 text-xs font-medium transition"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
