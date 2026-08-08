import { useCallback, useEffect, useRef, useState } from "react";
import { Track, type LocalParticipant, type LocalTrack } from "livekit-client";

export const PITCH_PRESETS = {
  off: 1.0,
  deeper: 0.8,
  higher: 1.35,
} as const;

export type PitchPreset = keyof typeof PITCH_PRESETS;

interface AudioGraph {
  context: AudioContext;
  source: MediaStreamAudioSourceNode;
  worklet: AudioWorkletNode;
  destination: MediaStreamAudioDestinationNode;
}

/**
 * Captures the local mic ourselves (rather than via LiveKit's built-in
 * TrackToggle) so we always hold a reference to the original, unprocessed
 * track — required to cleanly revert when the mask is turned off. Publish
 * and mask toggling both use LocalTrack.replaceTrack, which swaps the
 * outgoing MediaStreamTrack without renegotiating the connection.
 */
export function useVoiceMaskedMic(localParticipant: LocalParticipant) {
  const [micEnabled, setMicEnabled] = useState(false);
  const [preset, setPreset] = useState<PitchPreset>("off");
  const [error, setError] = useState<string | null>(null);

  const rawTrackRef = useRef<MediaStreamTrack | null>(null);
  const publishedTrackRef = useRef<LocalTrack | null>(null);
  const graphRef = useRef<AudioGraph | null>(null);

  const teardownGraph = useCallback(() => {
    const graph = graphRef.current;
    if (!graph) return;
    graph.worklet.disconnect();
    graph.source.disconnect();
    graph.destination.disconnect();
    graph.destination.stream.getTracks().forEach((t) => t.stop());
    void graph.context.close();
    graphRef.current = null;
  }, []);

  const enableMic = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rawTrack = stream.getAudioTracks()[0];
      rawTrackRef.current = rawTrack;

      const publication = await localParticipant.publishTrack(rawTrack, {
        source: Track.Source.Microphone,
        name: "microphone",
      });
      publishedTrackRef.current = publication.track ?? null;
      setMicEnabled(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not access the microphone");
    }
  }, [localParticipant]);

  const disableMic = useCallback(async () => {
    teardownGraph();
    if (publishedTrackRef.current) {
      await localParticipant.unpublishTrack(publishedTrackRef.current, true);
    }
    rawTrackRef.current?.stop();
    rawTrackRef.current = null;
    publishedTrackRef.current = null;
    setMicEnabled(false);
    setPreset("off");
  }, [localParticipant, teardownGraph]);

  useEffect(() => {
    let cancelled = false;

    async function applyPreset() {
      const publishedTrack = publishedTrackRef.current;
      const rawTrack = rawTrackRef.current;
      if (!micEnabled || !publishedTrack || !rawTrack) return;

      if (preset === "off") {
        teardownGraph();
        await publishedTrack.replaceTrack(rawTrack);
        return;
      }

      try {
        if (!graphRef.current) {
          const context = new AudioContext();
          await context.audioWorklet.addModule("/worklets/pitch-shift-processor.js");
          const source = context.createMediaStreamSource(new MediaStream([rawTrack]));
          const worklet = new AudioWorkletNode(context, "pitch-shift-processor");
          const destination = context.createMediaStreamDestination();
          source.connect(worklet).connect(destination);
          graphRef.current = { context, source, worklet, destination };
        }
        if (cancelled) return;

        const ratioParam = graphRef.current.worklet.parameters.get("pitchRatio");
        ratioParam?.setValueAtTime(PITCH_PRESETS[preset], graphRef.current.context.currentTime);

        const processedTrack = graphRef.current.destination.stream.getAudioTracks()[0];
        await publishedTrack.replaceTrack(processedTrack);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not apply voice mask");
      }
    }

    void applyPreset();
    return () => {
      cancelled = true;
    };
  }, [preset, micEnabled, teardownGraph]);

  useEffect(() => () => void disableMic(), []); // eslint-disable-line react-hooks/exhaustive-deps

  return { micEnabled, preset, setPreset, enableMic, disableMic, error };
}
