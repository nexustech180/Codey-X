import "@livekit/components-styles";
import { LiveKitRoom, GridLayout, ParticipantTile, RoomAudioRenderer, ControlBar, useTracks } from "@livekit/components-react";
import { Track } from "livekit-client";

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
      {canPublish && <ControlBar controls={{ chat: false, settings: false }} />}
    </LiveKitRoom>
  );
}
