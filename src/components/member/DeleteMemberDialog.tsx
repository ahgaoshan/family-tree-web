"use client";

import * as React from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

interface DeleteMemberDialogProps {
  member: MemberRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (member: MemberRow) => Promise<void>;
}

export function DeleteMemberDialog({
  member,
  open,
  onOpenChange,
  onConfirm,
}: DeleteMemberDialogProps) {
  const [deleting, setDeleting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleConfirm = async () => {
    if (!member) return;
    setDeleting(true);
    setError(null);
    try {
      await onConfirm(member);
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "删除失败");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            确认删除成员
          </DialogTitle>
          <DialogDescription>
            此操作不可撤销。成员的所有信息（含生平、关系）将一并删除。
          </DialogDescription>
        </DialogHeader>

        {member && (
          <div className="rounded-md border border-border bg-muted/30 p-3 space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-serif font-medium">{member.name}</span>
              {member.courtesy_name && (
                <span className="text-sm text-muted-foreground">
                  字 {member.courtesy_name}
                </span>
              )}
            </div>
            {member.generation_char && (
              <p className="text-xs text-muted-foreground">
                字辈：{member.generation_char}
              </p>
            )}
            {member.birth_year && (
              <p className="text-xs text-muted-foreground">
                生卒：{member.birth_year}
                {member.is_alive ? " - 至今" : ` - ${member.death_year ?? "?"}`}
              </p>
            )}
          </div>
        )}

        {error && (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={deleting}
          >
            取消
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={deleting}
          >
            {deleting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                删除中
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4 mr-2" />
                确认删除
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
