import { TrackSource } from "livekit-server-sdk";

export function buildPublishSources(opts: {
  isHost: boolean;
  speakingQueue: boolean;
  screenShareEnabled: boolean;
  mayShareScreen: boolean;
  micApproved: boolean;
}): TrackSource[] {
  const sources: TrackSource[] = [TrackSource.CAMERA];

  if (opts.isHost || !opts.speakingQueue || opts.micApproved) {
    sources.push(TrackSource.MICROPHONE);
  }

  if (opts.screenShareEnabled && (opts.isHost || opts.mayShareScreen)) {
    sources.push(TrackSource.SCREEN_SHARE);
  }

  return sources;
}