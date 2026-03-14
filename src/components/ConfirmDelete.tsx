import { type Dispatch, type SetStateAction } from "react";

interface ConfirmDeleteProps {
  message: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDelete({ message, onConfirm, onCancel }: ConfirmDeleteProps) {
  return (
    <div
      className="fixed inset-0 bg-background/70 backdrop-blur-sm z-[200] flex items-center justify-center"
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div className="bg-card border border-border rounded-2xl p-8 w-[min(420px,95vw)] text-center">
        <div className="text-4xl mb-4">🗑️</div>
        <div className="text-base font-semibold text-foreground mb-2">Confirmar Exclusão</div>
        <div className="text-sm text-muted-foreground mb-7 leading-relaxed">{message}</div>
        <div className="flex gap-3 justify-center">
          <button
            className="bg-destructive border border-destructive text-destructive-foreground px-5 py-2.5 rounded-lg cursor-pointer text-sm font-semibold transition-all hover:opacity-85"
            onClick={onConfirm}
          >
            Excluir
          </button>
          <button
            className="bg-muted-foreground/10 border border-muted-foreground/25 text-muted-foreground px-5 py-2.5 rounded-lg cursor-pointer text-sm font-semibold transition-all hover:opacity-85"
            onClick={onCancel}
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
