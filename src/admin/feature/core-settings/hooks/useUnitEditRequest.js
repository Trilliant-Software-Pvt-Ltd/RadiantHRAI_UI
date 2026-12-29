import { useEffect, useRef } from 'react';

export function useUnitEditRequest(organizationScope) {
  const sequence = useRef(0);
  const scope = useRef(organizationScope);
  useEffect(() => {
    scope.current = organizationScope;
    sequence.current += 1;
  }, [organizationScope]);
  return {
    begin: () => ++sequence.current,
    cancel: () => {
      sequence.current += 1;
    },
    isCurrent: (id, requestScope) => sequence.current === id && scope.current === requestScope,
  };
}
