import { AccessToken, TrackSource } from "livekit-server-sdk";
import type { Role, SessionTokens } from "@codey-x/shared-types";

interface Params {
  userId: string;
  displayName: string;
  role: Role;
  roomId: string;
}

/**
 * Returns null (rather than throwing) when LiveKit Cloud env vars aren't
 * configured, so the rest of the app degrades gracefully instead of
 * failing session creation.
 */
export async function mintLiveKitToken(params: Params): Promise<SessionTokens["liveKit"]> {
  const url = process.env.LIVEKIT_URL;
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  if (!url || !apiKey || !apiSecret) {
    return null;
  }

  const isInstructor = params.role === "INSTRUCTOR";
  const token = new AccessToken(apiKey, apiSecret, {
    identity: params.userId,
    name: params.displayName,
    ttl: "4h",
  });
  token.addGrant({
    room: params.roomId,
    roomJoin: true,
    canSubscribe: true,
    canPublish: isInstructor,
    canPublishData: true,
    canPublishSources: isInstructor
      ? [TrackSource.CAMERA, TrackSource.MICROPHONE, TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO]
      : [],
  });

  return { url, token: await token.toJwt() };
}
