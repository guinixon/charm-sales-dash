interface ModalOverlayProps {
  children: React.ReactNode;
  onClose: () => void;
}

export function ModalOverlay({ children, onClose }: ModalOverlayProps) {
  return (
    <div
      className="fixed inset-0 bg-background/70 backdrop-blur-sm z-[200] flex items-center justify-center"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-card border border-border rounded-2xl p-8 w-[min(780px,95vw)] max-h-[90vh] overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
