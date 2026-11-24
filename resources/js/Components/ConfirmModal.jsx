import { createPortal } from 'react-dom';
import { Loader2, ShieldAlert, X } from 'lucide-react';

export default function ConfirmModal({
    show,
    title = 'Konfirmasi',
    description,
    details = [],
    confirmLabel = 'Ya, Lanjutkan',
    processingLabel = 'Memproses...',
    processing = false,
    onClose,
    onConfirm,
}) {
    if (!show || typeof document === 'undefined') return null;

    return createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                    <div className="flex items-center gap-2">
                        <ShieldAlert className="h-4 w-4 text-rose-600" />
                        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
                    </div>
                    <button
                        type="button"
                        onClick={() => !processing && onClose()}
                        disabled={processing}
                        className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="space-y-3 p-4 text-xs text-slate-600">
                    {description && <p className="leading-relaxed">{description}</p>}

                    {details.length > 0 && (
                        <div className="space-y-1.5 rounded-md border border-slate-200 bg-slate-50 p-3">
                            {details.map((row, idx) => (
                                <div key={idx} className="flex justify-between gap-2">
                                    <span className="text-slate-500">{row.label}:</span>
                                    <span className={`text-right font-semibold text-slate-900 ${row.mono ? 'font-mono' : ''}`}>
                                        {row.value || '-'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={processing}
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                        >
                            <X className="h-3.5 w-3.5" />
                            <span>Batal</span>
                        </button>
                        <button
                            type="button"
                            onClick={onConfirm}
                            disabled={processing}
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-rose-600 px-3.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
                        >
                            {processing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            <span>{processing ? processingLabel : confirmLabel}</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
