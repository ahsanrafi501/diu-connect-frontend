'use client';

import { useState, type ComponentProps } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from './input';

type Props = Omit<ComponentProps<typeof Input>, 'type'> & { visibilityLabel?: string };

export function PasswordInput({
  visibilityLabel = 'password',
  className = '',
  disabled,
  id,
  ...props
}: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        {...props}
        id={id}
        disabled={disabled}
        className={`${className} pr-12`}
        type={visible ? 'text' : 'password'}
      />
      <button
        className="absolute inset-y-0 right-1 flex w-10 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
        type="button"
        disabled={disabled}
        aria-controls={id}
        aria-label={`${visible ? 'Hide' : 'Show'} ${visibilityLabel}`}
        aria-pressed={visible}
        onClick={() => setVisible((value) => !value)}
      >
        {visible ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
      </button>
    </div>
  );
}
