import { Header, Icon } from "../components/ui";
import { href } from "../lib/router";

/**
 * Attachment points for screens that arrive after S10c is merged:
 *  - approve:   목차 승인 (outline approval before drafting, then before publish)
 *  - knowledge: 지식 수준 (vault concepts and mastery overview; d-knowledge in the v2 mockups)
 * Replace this component's body per slot; the routes (#/approve/:jobId, #/knowledge/:jobId) and the
 * curriculum-tree links already exist.
 */
const TITLE = { approve: "목차 승인", knowledge: "지식 수준" } as const;

export default function SlotScreen({ slot, jobId }: { slot: "approve" | "knowledge"; jobId: string }) {
  return (
    <>
      <Header back={href({ name: "learn", jobId })} title={TITLE[slot]} />
      <main className="slot" data-slot={slot}>
        <a className="btn" href={href({ name: "learn", jobId })}><Icon name="chevL" size={18} />학습</a>
      </main>
    </>
  );
}
