# virtual-hand-interactive-experience
A browser-based interactive experience using hand tracking, face tracking and computer vision with JavaScript and MediaPipe.

## Gesture controls

1. Allow webcam access when prompted.
2. Close your fist near the virtual handle to grab it.
3. Move your fist to guide the handle. Open your hand to release it and return it to the base.

## Run locally

Clone or download the repository. From the project folder, run:

```sh
python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000). Use localhost or HTTPS for webcam access. An internet connection is required to load MediaPipe and its models.

## Project files

- `index.html` defines the camera interface.
- `style.css` styles the interface and visual effects.
- `script.js` tracks landmarks and updates the virtual prop.
