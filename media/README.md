# media/

Put your videos, images, renders and your logo here. Everything in this
folder except this README is ignored by git.

- Refer to a file from a slide by its path from the repo root, for example
  `![Robot arm](media/arm.jpg)` or `background_video: media/rollout.mp4`.
- Set your logo in a deck's `deck.yaml` with `logo: media/logo.svg`.
  Until you do, the footer shows a dashed "Your logo" placeholder while you
  edit. It is left out of PDF and shared builds.
- Prefer H.264 `.mp4` for video and `.svg`, `.png` or `.jpg` for images.
