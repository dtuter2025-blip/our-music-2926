import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  X,
  Lock,
  Unlock,
  Plus,
  Info,
  Loader2,
  LogOut,
  Mail,
} from 'lucide-react';

interface AdminModalProps {
  isOpen: boolean;
  isAdmin: boolean;
  adminEmail?: string | null;
  onClose: () => void;
  onLogin: () => Promise<{ ok: boolean; error?: string }>;
  onLogout: () => Promise<void> | void;
  onOpenUpload?: () => void;
  notice?: string;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  isOpen,
  isAdmin,
  adminEmail,
  onClose,
  onLogin,
  onLogout,
  onOpenUpload,
  notice,
}) => {
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const result = await onLogin();
      if (result.ok) {
        setErrorMsg('');
        onClose();
        if (notice && onOpenUpload) {
          onOpenUpload();
        }
      } else if (result.error) {
        setErrorMsg(result.error);
      }
    } catch {
      setErrorMsg('로그인 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (isSubmitting) return;
    setErrorMsg('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-sm bg-white rounded-[32px] shadow-2xl shadow-orange-950/20 border border-orange-100 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-orange-50 bg-[#FFF9F5]">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-2xl flex items-center justify-center text-white ${
                isAdmin ? 'bg-emerald-500 shadow-emerald-200' : 'bg-[#004E64] shadow-teal-200'
              } shadow-md`}
            >
              {isAdmin ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">관리자 모드</h3>
              <p className="text-[11px] font-bold text-slate-400">
                {isAdmin ? 'Google 계정 인증됨' : '관리자 Google 계정 로그인'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-orange-100 text-slate-400 hover:text-[#FF6B35] flex items-center justify-center transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {isAdmin ? (
            <div className="space-y-4 text-center">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold space-y-1.5">
                <div className="flex items-center justify-center gap-1.5 text-emerald-600 font-black">
                  <Unlock className="w-4 h-4" />
                  <span>현재 관리자 모드입니다</span>
                </div>
                {adminEmail && (
                  <p className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-bold bg-white/80 px-2.5 py-1 rounded-full border border-emerald-200/70">
                    <Mail className="w-3 h-3" />
                    <span>{adminEmail}</span>
                  </p>
                )}
                <p className="text-[11px] text-emerald-700 font-medium pt-0.5">
                  업로드, 곡 정보·가사 수정, 순서 변경, 삭제 권한이 활성화되었습니다.
                </p>
              </div>

              {onOpenUpload && (
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onOpenUpload();
                  }}
                  className="w-full py-2.5 rounded-2xl bg-[#FF6B35] hover:bg-[#ff7b4b] text-white text-xs font-black shadow-md shadow-orange-200 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>새 음원 등록하기</span>
                </button>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black transition-colors"
                >
                  닫기
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onLogout();
                    handleClose();
                  }}
                  className="flex-1 py-2.5 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-black shadow-md shadow-rose-200 transition-colors flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>로그아웃</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {notice && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold flex items-start gap-2">
                  <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="leading-snug">{notice}</p>
                </div>
              )}

              <div className="p-4 rounded-2xl bg-[#FFF9F5] border border-orange-100 text-slate-600 text-xs font-medium space-y-1.5 leading-relaxed">
                <p className="font-black text-slate-800">
                  학생·방문자는 로그인 없이 감상할 수 있습니다.
                </p>
                <p className="text-[11.5px] text-slate-500">
                  음원 업로드·수정·삭제·순서 변경은 등록된 관리자 Google 계정으로 로그인한 경우에만 서버에서 허용됩니다.
                </p>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-[11.5px] font-bold flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
                  <span className="leading-snug">{errorMsg}</span>
                </div>
              )}

              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleGoogleSignIn}
                className="w-full py-3 px-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-sm font-black shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2.5 disabled:opacity-60 disabled:cursor-wait"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#004E64]" />
                    <span>Google 로그인 중...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    <span>Google 계정으로 로그인</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleClose}
                className="w-full py-2.5 rounded-2xl border border-slate-200 text-xs font-black text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50"
              >
                취소
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
