import type { FeedbackInternalOptions } from '@bugtrack/core';
import type { VNode } from 'preact';
import { h } from 'preact'; // eslint-disable-line @typescript-eslint/no-unused-vars
import { BugTrackLogo } from './BugTrackLogo';

export interface Props {
  options: FeedbackInternalOptions;
}

export function DialogHeader({ options }: Props): VNode {
  return (
    <h2 class="dialog__header">
      <span class="dialog__title">{options.formTitle}</span>
      {options.showBranding ? (
        <a
          class="brand-link"
          target="_blank"
          href="https://bugtrack.io/welcome/"
          title="Powered by BugTrack"
          rel="noopener noreferrer"
        >
          <BugTrackLogo />
        </a>
      ) : null}
    </h2>
  );
}
