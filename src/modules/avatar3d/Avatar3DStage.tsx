import React, { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import type { Avatar3DStageProps } from './Avatar3DStageInner';

const LazyAvatar3DStageInner = React.lazy(() => import('./Avatar3DStageInner'));

export const Avatar3DStage: React.FC<Avatar3DStageProps> = (props) => {
  const heightClass = props.heightClass || 'h-72 sm:h-80';
  return (
    <Suspense
      fallback={
        <div
          className={`w-full ${heightClass} rounded-2xl border border-[var(--border)] bg-[var(--g-alt)] flex flex-col items-center justify-center gap-2 text-xs text-[var(--ink-muted)]`}
        >
          <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" />
          <span>Đang tải sân khấu 3D...</span>
        </div>
      }
    >
      <LazyAvatar3DStageInner {...props} />
    </Suspense>
  );
};
