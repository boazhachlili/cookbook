# Video acquisition proof of concept

A private Cloud Run service accepts `POST /download` with `{"url":"https://www.youtube.com/watch?v=VIDEO_ID"}`. It downloads one video temporarily and returns `{"ok":true,"bytes":123}` only after a non-empty file is present, then deletes it. It does not return or retain the video, extract frames, or integrate with the recipe skill yet. Only download videos you have permission to use.

Cloud Run IAM is the authentication boundary; the app itself does not authenticate. Never deploy it publicly or expose the container directly to untrusted traffic. The API accepts supported HTTPS YouTube video URLs, strips extra parameters and constructs a canonical URL before invoking yt-dlp with argument arrays, not a shell. Playlists are disabled. It permits one download per instance, returning 429 when busy. A 120-second process timeout, yt-dlp's 100 MiB limit, directory size monitoring and a final size check bound work; monitoring is periodic, so transient disk use can overshoot. Cloud Run's memory-backed temporary filesystem shares the instance's memory. Temporary files are deleted after each request, including failures; abrupt instance termination discards the instance filesystem. Source availability, YouTube restrictions and extractor changes can cause downloads to fail. Keep yt-dlp and the container dependencies updated.

## Local tests

```sh
node --test services/video-acquisition/server.test.mjs
```

The tests use a fake downloader; they do not verify YouTube or the container. With Docker installed, build and check dependencies with:

```sh
docker build -t video-acquisition services/video-acquisition
docker run --rm --entrypoint sh video-acquisition -c 'node --version && yt-dlp --version && deno --version && ffmpeg -version | head -1'
```

## Deploy from Cloud Shell

The required Run, Cloud Build and Artifact Registry APIs must be enabled. You need permissions to build and deploy, act as the chosen runtime service account, and invoke the service. These commands create a Cloud Run service and incur usage charges. Use a fresh service name; if updating an existing service, first verify its IAM policy has no `allUsers` or `allAuthenticatedUsers` invoker binding and that the invoker IAM check is enabled. `--no-allow-unauthenticated` alone does not remove a pre-existing public IAM binding.

```sh
# Check out this PR branch, or main after it is merged.
git clone https://github.com/boazhachlili/cookbook.git
cd cookbook
git checkout BRANCH_NAME
PROJECT_ID="$(gcloud config get-value project)"
REGION="me-west1"
SERVICE="video-acquisition-poc"
# Verify PROJECT_ID, REGION, and SERVICE before proceeding.
printf '%s\n' "$PROJECT_ID" "$REGION" "$SERVICE"
gcloud run deploy "$SERVICE" \
  --project "$PROJECT_ID" --region "$REGION" \
  --source services/video-acquisition --no-allow-unauthenticated \
  --cpu 1 --memory 2Gi --min-instances 0 --max-instances 1 \
  --concurrency 1 --timeout 180s
```

For a different caller, grant `roles/run.invoker` on this service to its Google identity using your normal IAM process. The deployer needs that role too for the following smoke test. Use an ID token, not an OAuth access token. Replace the example with a short, permitted public video URL:

```sh
SERVICE_URL="$(gcloud run services describe "$SERVICE" --project "$PROJECT_ID" --region "$REGION" --format='value(status.url)')"
TOKEN="$(gcloud auth print-identity-token)"
VIDEO_URL='https://www.youtube.com/watch?v=VIDEO_ID'
# JSON-encode the URL without shell interpolation into JSON.
VIDEO_URL="$VIDEO_URL" node -e 'process.stdout.write(JSON.stringify({url:process.env.VIDEO_URL}))' > /tmp/video-request.json
curl --fail-with-body --max-time 180 -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' --data-binary @/tmp/video-request.json \
  "$SERVICE_URL/download"
rm /tmp/video-request.json
```

A successful response reports `ok: true` and a positive byte count. A 401/403 indicates an authentication or IAM issue; a 502 indicates the download failed or exceeded a limit. Confirm unauthenticated access is denied separately:

```sh
curl -i -H 'Content-Type: application/json' -d '{"url":"https://youtu.be/abcdefghijk"}' "$SERVICE_URL/download"
```

Expect 401 or 403; if it returns an application response, remove public access and review the service's IAM settings. No deployment or live YouTube smoke test is implied by this document.
