import { useLocalParticipant } from "@livekit/components-react";
import { PITCH_PRESETS, useVoiceMaskedMic, type PitchPreset } from "./useVoiceMaskedMic";

const PRESET_LABELS: Record<PitchPreset, string> = {
  off: "No mask",
  deeper: "Deeper voice",
  higher: "Higher voice",
};

export default function VoiceMaskControl() {
  const { localParticipant } = useLocalParticipant();
  const { micEnabled, preset, setPreset, enableMic, disableMic, error } = useVoiceMaskedMic(localParticipant);

  return (
    <div style={{ marginTop: "0.5rem" }}>
      {!micEnabled ? (
        <button type="button" onClick={enableMic}>
          Enable mic
        </button>
      ) : (
        <>
          <button type="button" onClick={disableMic}>
            Disable mic
          </button>
          <select value={preset} onChange={(e) => setPreset(e.target.value as PitchPreset)} style={{ marginLeft: "0.5rem" }}>
            {(Object.keys(PITCH_PRESETS) as PitchPreset[]).map((p) => (
              <option key={p} value={p}>
                {PRESET_LABELS[p]}
              </option>
            ))}
          </select>
        </>
      )}
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
