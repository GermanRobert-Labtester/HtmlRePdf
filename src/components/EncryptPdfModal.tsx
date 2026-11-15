/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Lock,
  X,
  ShieldCheck,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
} from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
} from './studioToolsShared';

interface EncryptPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onCompleted: () => void;
  onOpenInViewer: (result: StudioToolResult) => void;
  onNotify?: (msg: string, result?: StudioToolResult) => void;
}

export const EncryptPdfModal: React.FC<EncryptPdfModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  onCompleted,
  onOpenInViewer,
  onNotify,
}) => {
  const [selectedFile, setSelectedFile] = useState<string>(initialFileName);
  const [userPassword, setUserPassword] = useState<string>('');
  const [ownerPassword, setOwnerPassword] = useState<string>('');
  const [showPasswords, setShowPasswords] = useState<boolean>(false);
  const [allowPrint, setAllowPrint] = useState<boolean>(true);
  const [allowCopy, setAllowCopy] = useState<boolean>(false);
  const [allowModify, setAllowModify] = useState<boolean>(false);
  const [allowAnnotations, setAllowAnnotations] = useState<boolean>(false);
  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(StudioToolResult & { hasUserPassword?: boolean }) | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(initialFileName || historyList[0]?.fileName || '');
      setError(null);
      setResult(null);
    }
  }, [isOpen, initialFileName, historyList]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleEncrypt = async () => {
    setIsApplying(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/encrypt-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
        body: JSON.stringify({
          fileName: selectedFile,
          userPassword: userPassword.trim() || undefined,
          ownerPassword: ownerPassword.trim(),
          allowPrint,
          allowCopy,
          allowModify,
          allowAnnotations,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Encryption failed');
      setResult(data);
      onCompleted();
      onNotify?.(`Locked PDF created: ${data.fileName}`, data);
    } catch (err: any) {
      setError(err?.message || 'Failed to encrypt PDF');
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div
      data-testid="encrypt-pdf-modal"
      className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-500/20 border border-rose-200 dark:border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Password Encryption &amp; Permissions Locker
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                128-bit PDF encryption with Document Open &amp; Owner Permissions restrictions
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <StudioSourceSelector
            selectedFile={selectedFile}
            historyList={historyList}
            onChangeFile={setSelectedFile}
            disabled={isApplying}
          />

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                <span>Encryption Passwords</span>
              </span>
              <button
                type="button"
                onClick={() => setShowPasswords((v) => !v)}
                className="text-[11px] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1"
              >
                {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPasswords ? 'Hide' : 'Show'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-medium text-slate-700 dark:text-slate-300 block mb-1">
                  Owner Permissions Password (Required)
                </label>
                <input
                  data-testid="encrypt-owner-password"
                  type={showPasswords ? 'text' : 'password'}
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  placeholder="Min 4 chars (required)"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono text-xs"
                />
                <p className="text-[10px] text-slate-500 mt-1">Required to unlock permissions or edit restrictions</p>
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-700 dark:text-slate-300 block mb-1">
                  User Document Open Password (Optional)
                </label>
                <input
                  data-testid="encrypt-user-password"
                  type={showPasswords ? 'text' : 'password'}
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  placeholder="Leave blank for open without prompt"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono text-xs"
                />
                <p className="text-[10px] text-slate-500 mt-1">Must differ from Owner password if provided</p>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 space-y-2.5 text-xs">
            <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Reader Permissions Policy</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { label: 'Allow High-Res Printing', checked: allowPrint, set: setAllowPrint },
                { label: 'Allow Text & Image Copying', checked: allowCopy, set: setAllowCopy },
                { label: 'Allow Document Modification', checked: allowModify, set: setAllowModify },
                { label: 'Allow Comments & Form Filling', checked: allowAnnotations, set: setAllowAnnotations },
              ].map((perm) => (
                <label
                  key={perm.label}
                  className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={perm.checked}
                    onChange={(e) => perm.set(e.target.checked)}
                    className="rounded accent-rose-600"
                  />
                  <span className="text-slate-800 dark:text-slate-200 font-medium">{perm.label}</span>
                </label>
              ))}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="encrypt-pdf"
              headline={
                result.hasUserPassword
                  ? 'PDF Locked with User Open + Owner Permissions Passwords'
                  : 'PDF Locked with Owner Permissions Policy'
              }
              detailLine={`128-bit encrypted output: ${result.fileName}`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="encrypt-pdf-apply-btn"
            disabled={!selectedFile || !ownerPassword.trim() || isApplying}
            onClick={handleEncrypt}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white flex items-center gap-1.5 shadow"
          >
            {isApplying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
            <span>{isApplying ? 'Encrypting PDF...' : 'Lock & Save Version'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
