"use client";

import ComingSoon from "@/components/ComingSoon";
import { IconGrad } from "@/components/icons";

export default function LearningPage() {
  return (
    <ComingSoon
      icon={<IconGrad width={26} height={26} />}
      title="Learning"
      tagline="Track skills, certifications and progress toward your career track."
      phase="Phase 2"
      features={[
        "Track skills with 0–100% progress per learning track.",
        "Next-skill recommendations based on your goals.",
        "Weak-area detection across your skill graph.",
        "Tie learning progress to business outcomes.",
        "Certification & course pipeline.",
        "Daily-plan integration (e.g. “finish the LangGraph module”).",
      ]}
    />
  );
}
