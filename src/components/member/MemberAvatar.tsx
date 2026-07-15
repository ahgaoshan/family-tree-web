"use client";

import * as React from "react";
import { Upload, User as UserIcon, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { uploadMemberAvatar } from "@/lib/supabase/queries";

interface MemberAvatarProps {
  /** 成员 ID（用于存储路径） */
  memberId?: string;
  /** 家族 ID */
  familyId: string;
  /** 当前头像 URL */
  url: string | null;
  /** 上传后回调 */
  onUploaded: (url: string) => void;
  /** 姓名首字（无头像时占位） */
  fallbackName?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const SIZE_CLASSES: Record<NonNullable<MemberAvatarProps["size"]>, string> = {
  sm: "h-12 w-12 text-base",
  md: "h-20 w-20 text-2xl",
  lg: "h-28 w-28 text-4xl",
};

/**
 * 成员头像组件
 * - 显示已有头像或姓名首字占位
 * - 支持点击/拖拽上传
 * - 上传到 Supabase Storage
 */
export function MemberAvatar({
  memberId,
  familyId,
  url,
  onUploaded,
  fallbackName,
  className,
  size = "md",
}: MemberAvatarProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);
  const [dragOver, setDragOver] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("仅支持图片文件");
      return;
    }
    if (!memberId) {
      setError("请先保存成员后再上传头像");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const publicUrl = await uploadMemberAvatar(familyId, memberId, file);
      onUploaded(publicUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "上传失败");
    } finally {
      setUploading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const initial = fallbackName?.charAt(0) || "氏";

  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={cn(
          "group relative flex items-center justify-center overflow-hidden rounded-full border-2 border-border bg-muted cursor-pointer transition-colors hover:border-primary",
          SIZE_CLASSES[size],
          dragOver && "border-primary bg-primary/5"
        )}
        aria-label="上传头像"
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={fallbackName || "头像"}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="font-serif text-primary">{initial}</span>
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
          {uploading ? (
            <span className="text-xs text-white animate-pulse">上传中...</span>
          ) : (
            <Upload className="h-5 w-5 text-white" />
          )}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleInputChange}
      />
      {error && (
        <p className="text-xs text-destructive flex items-center gap-1">
          <X className="h-3 w-3" />
          {error}
        </p>
      )}
      {!url && !error && (
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <UserIcon className="h-3 w-3" />
          点击上传
        </p>
      )}
    </div>
  );
}
