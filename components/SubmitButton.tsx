"use client";

import { useFormStatus } from "react-dom";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  /** 지정하면 제출 전에 확인 창을 띄움 */
  confirmText?: string;
  pendingText?: string;
};

export function SubmitButton({ children, confirmText, pendingText, className = "btn-primary", ...rest }: Props) {
  const { pending } = useFormStatus();
  return (
    <button
      {...rest}
      type="submit"
      className={className}
      disabled={pending || rest.disabled}
      onClick={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
        rest.onClick?.(e);
      }}
    >
      {pending && pendingText ? pendingText : children}
    </button>
  );
}
