# Optional local video acquisition (Mac)

Only download videos you have permission to download. This is a user-side operation, not a prerequisite for extracting an already uploaded video.

For the user's existing yt-dlp and Deno installation:

```bash
yt-dlp --js-runtimes "deno:$HOME/.deno/bin/deno" --no-playlist -f "best[ext=mp4]/best" -P ~/Downloads "YOUTUBE_URL"
```

Upload the resulting video into the chat. If the format is unavailable, inspect available formats with `yt-dlp -F` and choose a compatible combined audio/video format; separate streams may require FFmpeg. If stuck, retry with `--verbose --socket-timeout 15 --retries 1` and inspect the output. Do not guarantee that all links or formats will work.

If direct video analysis is unavailable, extract representative frames and audio/captions locally and upload those instead.
