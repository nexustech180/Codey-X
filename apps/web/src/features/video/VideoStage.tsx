import "@livekit/components-styles";
import { LiveKitRoom, GridLayout, ParticipantTile, RoomAudioRenderer, ControlBar, useTracks } from "@livekit/components-react";
import { Track } from "livekit-client";
import VoiceMaskControl from "../voice-mask/VoiceMaskControl";

function VideoGrid() {
  const tracks = useTracks([Track.Source.Camera, Track.Source.ScreenShare]);
  return (
    <GridLayout tracks={tracks} style={{ height: 320 }}>
      <ParticipantTile />
    </GridLayout>
  );
}

interface Props {
  serverUrl: string;
  token: string;
  canPublish: boolean;
}

export default function VideoStage({ serverUrl, token, canPublish }: Props) {
  return (
    <LiveKitRoom serverUrl={serverUrl} token={token} connect audio={false} video={false}>
      <VideoGrid />
      <RoomAudioRenderer />
      {canPublish && (
        <>
          {/* Microphone is handled by VoiceMaskControl instead, so it can
              capture the raw track itself and pitch-shift it before publish. */}
          <ControlBar controls={{ chat: false, settings: false, microphone: false }} />
          <VoiceMaskControl />
        </>
      )}
    </LiveKitRoom>
  );
}
