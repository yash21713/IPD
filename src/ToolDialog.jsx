import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export function Glass({ as: Tag = 'div', className = '', ...props }) {
  function light(event) {
    if (event.pointerType === 'touch') return;
    const panel = event.currentTarget;
    const bounds = panel.getBoundingClientRect();
    panel.style.setProperty('--light-x', (event.clientX - bounds.left) + 'px');
    panel.style.setProperty('--light-y', (event.clientY - bounds.top) + 'px');
  }
  return <Tag className={'glass ' + className} onPointerMove={light} {...props} />;
}

export function ToolDialog({ title, closeLabel, onClose, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog ref={dialog} className="tool-dialog" aria-labelledby="tool-title" onClose={onClose}
      onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
      <Glass className="tool-panel">
        <div className="help-heading">
          <h2 id="tool-title">{title}</h2>
          <button type="button" className="icon-button" aria-label={closeLabel} onClick={() => dialog.current.close()}>
            <X size={20} />
          </button>
        </div>
        {children}
      </Glass>
    </dialog>
  );
}
