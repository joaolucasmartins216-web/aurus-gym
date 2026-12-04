import React, { Suspense, lazy } from 'react';
import type { HolographicBody3DProps } from './HolographicBody3D';

// O 3D (three.js) é o maior pedaço do app: só é baixado quando a estátua aparece na tela.
const HolographicBody3D = lazy(() =>
  import('./HolographicBody3D').then((m) => ({ default: m.HolographicBody3D }))
);

export function LazyHolographicBody3D(props: HolographicBody3DProps) {
  return (
    <Suspense fallback={<div className={props.className} aria-hidden="true" />}>
      <HolographicBody3D {...props} />
    </Suspense>
  );
}
