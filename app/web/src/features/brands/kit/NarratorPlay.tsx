import { useShell } from "@/app/Layout";
import { PlayButton } from "@/features/library";
import { sampleVoice } from "@/features/library/api";

/** Hear the brand's narrator say one of its own lines. Each sample is made once, then kept */
export function NarratorPlay({ draft }: { draft: any }) {
  const { say } = useShell();
  const n = draft.audio?.voices?.narrator || {};
  const text = draft.voice?.examples?.[0] || draft.tagline || draft.name;
  return (
    <PlayButton
      title={`${draft.name} narrator`}
      subtitle={text}
      onBeforePlay={() =>
        sampleVoice({ provider: n.provider || "elevenlabs", voiceId: n.voice_id, text, modelId: n.model_id, settings: n.settings }).then(
          (r) => r.url,
          (e) => (say({ text: e.message }), null)
        )
      }
    />
  );
}
