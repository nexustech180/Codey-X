import type { Role, SessionTokens } from "@codey-x/shared-types";
import VideoStage from "./VideoStage";

interface Props {
  liveKit: SessionTokens["liveKit"];
  role: Role;
}

export default function VideoPanel({ liveKit, role }: Props) {
  if (!liveKit) {
    return (
      <p className="muted">
        Video isn't configured for this classroom yet — the instructor needs to add LiveKit Cloud credentials
        (LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET) to the server's environment.
      </p>
    );
  }

  return <VideoStage serverUrl={liveKit.url} token={liveKit.token} canPublish={role === "INSTRUCTOR"} />;
}
