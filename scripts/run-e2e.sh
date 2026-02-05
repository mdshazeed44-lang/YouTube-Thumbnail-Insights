#!/usr/bin/env bash
# Guarded E2E runner for transcriptService
# Usage: YTA_E2E=1 YTA_E2E_VIDEO_ID=<videoId> YOUTUBE_API_KEY=<key> ./scripts/run-e2e.sh
if [ "$YTA_E2E" != "1" ]; then
  echo "YTA_E2E not enabled; set YTA_E2E=1 to run e2e tests"
  exit 0
fi
if [ -z "$YOUTUBE_API_KEY" ]; then
  echo "Missing YOUTUBE_API_KEY; aborting to avoid accidental quota usage"
  exit 1
fi
if [ -z "$YTA_E2E_VIDEO_ID" ]; then
  echo "Missing YTA_E2E_VIDEO_ID; set the target video id for the e2e test"
  exit 1
fi
export YTA_E2E=1
export YTA_E2E_VIDEO_ID
npx jest src/__tests__/transcriptService.e2e.test.js --runInBand
