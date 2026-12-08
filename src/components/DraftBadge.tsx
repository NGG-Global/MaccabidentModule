import { ui } from '../content';
import { env } from '../config/env';
import type { ApprovalStatus } from '../content/schema';

/**
 * Marks content that has not been professionally approved.
 * Not mounted anywhere since the review of 7.12: learners no longer see development markers in any build.
 * The approval status itself stays in the content, and VITE_ALLOW_DRAFT still decides whether drafts are shown.
 */
export function DraftBadge({ status }: { status: ApprovalStatus }) {
  if (status !== 'DRAFT' || !env.showDraftContent) return null;
  return (
    <span
      data-testid="draft-badge"
      title={ui.draftBadgeHint}
      className="inline-flex items-center rounded-full border border-amber-700 bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900"
    >
      {ui.draftBadge}
    </span>
  );
}
