// Entry point for GitHub Actions: only the EP19 composition. Public folder is built by the workflow.
import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { Ep19, LEN19 } from './Final19';
registerRoot(() => React.createElement(Composition, { id: 'Ep19', component: Ep19 as never, width: 1080, height: 1920, fps: 30, durationInFrames: LEN19, defaultProps: { dir: 'frames', step: 1, audio: 'audio.mp3' } }));
