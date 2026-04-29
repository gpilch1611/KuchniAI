import { useModalStateStage1 } from './useModalStateStage1.js';
import { useModalStateStage2 } from './useModalStateStage2.js';
import { useModalStateStage3 } from './useModalStateStage3.js';

/**
 * Composition wrapper that flattens modal state across stage1/2/3 into a single object.
 * This reduces wiring noise in the root component while preserving current behavior.
 */
export function useUnifiedModalState() {
  const s1 = useModalStateStage1();
  const s2 = useModalStateStage2();
  const s3 = useModalStateStage3();
  return { ...s1, ...s2, ...s3 };
}

